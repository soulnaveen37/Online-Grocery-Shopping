package com.freshcart.config;

import com.freshcart.auth.AuthCookies;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Resolves the JWT for the resource server: an explicit Authorization: Bearer header, otherwise the
 * FC_TOKEN cookie.
 *
 * <p>Why the indirection: Spring Security skips CSRF for every request on which the resource server's
 * BearerTokenResolver finds a token. A cookie is sent automatically by browsers, so resolving it directly
 * would switch CSRF protection off for cookie-authenticated requests. Instead, {@link #cookieFilter()} runs
 * <em>after</em> CsrfFilter and exposes the cookie token as a request attribute. During the CSRF check that
 * attribute does not exist yet, so CSRF is only skipped for real Authorization headers (which browsers never
 * add on their own).
 *
 * <p>An invalid or expired cookie is ignored: the request continues anonymously, so public endpoints still
 * work and protected ones answer 401.
 */
public class CookieBearerTokenResolver implements BearerTokenResolver {

    static final String ATTRIBUTE = CookieBearerTokenResolver.class.getName() + ".token";

    private final JwtDecoder decoder;
    private final DefaultBearerTokenResolver headerResolver = new DefaultBearerTokenResolver();

    public CookieBearerTokenResolver(JwtDecoder decoder) {
        this.decoder = decoder;
    }

    @Override
    public String resolve(HttpServletRequest request) {
        String header = headerResolver.resolve(request);
        if (header != null) {
            return header;
        }
        Object fromCookie = request.getAttribute(ATTRIBUTE);
        return fromCookie instanceof String s ? s : null;
    }

    /** Must be registered after CsrfFilter and before BearerTokenAuthenticationFilter. */
    public OncePerRequestFilter cookieFilter() {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                    throws ServletException, IOException {
                String token = cookieToken(request);
                if (token != null) {
                    request.setAttribute(ATTRIBUTE, token);
                }
                chain.doFilter(request, response);
            }
        };
    }

    private String cookieToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie c : cookies) {
            if (AuthCookies.TOKEN_COOKIE.equals(c.getName()) && c.getValue() != null && !c.getValue().isBlank()) {
                try {
                    decoder.decode(c.getValue());
                    return c.getValue();
                } catch (JwtException e) {
                    return null;
                }
            }
        }
        return null;
    }
}
