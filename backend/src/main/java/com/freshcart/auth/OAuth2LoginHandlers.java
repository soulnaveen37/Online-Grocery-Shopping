package com.freshcart.auth;

import com.freshcart.config.AppProperties;
import com.freshcart.user.AuthProvider;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;

/** On success: upsert the user, set FC_TOKEN and redirect to the frontend. On failure: back to /login?error=oauth. */
@Component
public class OAuth2LoginHandlers {

    private static final Logger log = LoggerFactory.getLogger(OAuth2LoginHandlers.class);

    private final OAuthAccountService accounts;
    private final TokenService tokens;
    private final AuthCookies cookies;
    private final String frontend;

    public OAuth2LoginHandlers(OAuthAccountService accounts, TokenService tokens, AuthCookies cookies, AppProperties props) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.cookies = cookies;
        this.frontend = props.frontendBase();
    }

    public void onSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException {
        try {
            if (!(authentication instanceof OAuth2AuthenticationToken token)) {
                throw new IllegalStateException("Unexpected authentication type");
            }
            String registrationId = token.getAuthorizedClientRegistrationId();
            Map<String, Object> a = token.getPrincipal().getAttributes();
            AuthProvider provider;
            String providerId;
            String name;
            String avatar;
            if ("google".equals(registrationId)) {
                provider = AuthProvider.GOOGLE;
                providerId = str(a.get("sub"));
                name = str(a.get("name"));
                avatar = str(a.get("picture"));
            } else if ("github".equals(registrationId)) {
                provider = AuthProvider.GITHUB;
                providerId = str(a.get("id"));
                name = str(a.get("name")) != null ? str(a.get("name")) : str(a.get("login"));
                avatar = str(a.get("avatar_url"));
            } else {
                throw new IllegalStateException("Unknown provider " + registrationId);
            }
            String email = str(a.get("email"));
            if (email == null || !Boolean.TRUE.equals(a.get("email_verified"))) {
                log.info("OAuth2 login via {} rejected: no verified email", registrationId);
                redirectFailure(request, response);
                return;
            }
            var user = accounts.upsert(provider, providerId, email, name, avatar);
            cookies.set(response, tokens.issue(user));
            invalidateSession(request);
            response.sendRedirect(frontend + "/auth/callback");
        } catch (RuntimeException e) {
            log.warn("OAuth2 login failed: {}", e.getMessage());
            redirectFailure(request, response);
        }
    }

    public void onFailure(HttpServletRequest request, HttpServletResponse response, AuthenticationException ex)
            throws IOException {
        log.info("OAuth2 login failed: {}", ex.getMessage());
        redirectFailure(request, response);
    }

    private void redirectFailure(HttpServletRequest request, HttpServletResponse response) throws IOException {
        invalidateSession(request);
        response.sendRedirect(frontend + "/login?error=oauth");
    }

    private static void invalidateSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    private static String str(Object o) {
        return o == null || o.toString().isBlank() ? null : o.toString();
    }
}
