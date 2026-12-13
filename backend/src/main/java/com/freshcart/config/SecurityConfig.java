package com.freshcart.config;

import com.freshcart.auth.GitHubAwareOAuth2UserService;
import com.freshcart.auth.OAuth2LoginHandlers;
import com.freshcart.common.ProblemDetails;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.savedrequest.NullRequestCache;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, JwtDecoder jwtDecoder, AppProperties props,
                                    OAuth2Providers providers, OAuth2LoginHandlers oauthHandlers,
                                    GitHubAwareOAuth2UserService oauthUserService,
                                    com.freshcart.user.UserRepository users) throws Exception {
        AuthenticationEntryPoint entryPoint = (req, res, ex) ->
                ProblemDetails.write(res, HttpStatus.UNAUTHORIZED, "Authentication required.");
        AccessDeniedHandler deniedHandler = (req, res, ex) -> ProblemDetails.write(res, HttpStatus.FORBIDDEN,
                ex instanceof CsrfException ? "Invalid or missing CSRF token." : "You do not have permission to perform this action.");

        CookieCsrfTokenRepository csrfRepo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepo.setCookieCustomizer(c -> c.sameSite("Lax").secure(props.cookie() != null && props.cookie().secure()));
        // Plain (non-XOR) handler: the raw XSRF-TOKEN cookie value is accepted as the X-XSRF-TOKEN header.
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();

        // Authorities come from the user's CURRENT role in the database, not the role baked into the token,
        // so promoting or demoting an admin takes effect on their very next request.
        // A token for a deleted user gets no authorities.
        JwtAuthenticationConverter jwtConverter = new JwtAuthenticationConverter();
        jwtConverter.setJwtGrantedAuthoritiesConverter(jwt -> {
            try {
                return users.findById(Long.valueOf(jwt.getSubject()))
                        .<java.util.Collection<org.springframework.security.core.GrantedAuthority>>map(u ->
                                java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_" + u.getRole().name())))
                        .orElse(java.util.List.of());
            } catch (NumberFormatException e) {
                return java.util.List.of();
            }
        });

        CookieBearerTokenResolver tokenResolver = new CookieBearerTokenResolver(jwtDecoder);

        http
                .addFilterAfter(tokenResolver.cookieFilter(), CsrfFilter.class)
                .csrf(c -> c.csrfTokenRepository(csrfRepo)
                        .csrfTokenRequestHandler(csrfHandler)
                        .ignoringRequestMatchers("/api/auth/login", "/api/auth/register"))
                .cors(c -> c.disable())
                .formLogin(f -> f.disable())
                .httpBasic(b -> b.disable())
                .logout(l -> l.disable())
                // A session exists only transiently during the OAuth2 redirect dance; API auth is the JWT cookie.
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .securityContext(sc -> sc.securityContextRepository(new RequestAttributeSecurityContextRepository()))
                .requestCache(rc -> rc.requestCache(new NullRequestCache()))
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.GET, "/api/categories", "/api/products", "/api/products/**").permitAll()
                        .requestMatchers("/api/auth/csrf", "/api/auth/providers", "/api/auth/login",
                                "/api/auth/register", "/api/auth/logout").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/messages").permitAll()
                        .requestMatchers("/oauth2/**", "/login/oauth2/**", "/error").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o
                        .bearerTokenResolver(tokenResolver)
                        .jwt(j -> j.decoder(jwtDecoder).jwtAuthenticationConverter(jwtConverter))
                        .authenticationEntryPoint(entryPoint)
                        .accessDeniedHandler(deniedHandler))
                .exceptionHandling(e -> e.authenticationEntryPoint(entryPoint).accessDeniedHandler(deniedHandler))
                .headers(h -> h
                        .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                        .frameOptions(f -> f.deny())
                        .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN)));

        providers.repository().ifPresent(repo -> {
            try {
                http.oauth2Login(o -> o
                        .clientRegistrationRepository(repo)
                        .loginPage(props.frontendBase() + "/login")
                        .authorizationEndpoint(ae -> ae.authorizationRequestResolver(lenientResolver(repo)))
                        .userInfoEndpoint(u -> u.userService(oauthUserService))
                        .successHandler(oauthHandlers::onSuccess)
                        .failureHandler(oauthHandlers::onFailure));
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
        return http.build();
    }

    /** Unknown registration ids fall through to a normal 404 instead of a 500 from the redirect filter. */
    private static OAuth2AuthorizationRequestResolver lenientResolver(ClientRegistrationRepository repo) {
        var delegate = new DefaultOAuth2AuthorizationRequestResolver(repo,
                OAuth2AuthorizationRequestRedirectFilter.DEFAULT_AUTHORIZATION_REQUEST_BASE_URI);
        return new OAuth2AuthorizationRequestResolver() {
            @Override
            public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
                try {
                    return delegate.resolve(request);
                } catch (IllegalArgumentException e) {
                    return null;
                }
            }

            @Override
            public OAuth2AuthorizationRequest resolve(HttpServletRequest request, String clientRegistrationId) {
                try {
                    return delegate.resolve(request, clientRegistrationId);
                } catch (IllegalArgumentException e) {
                    return null;
                }
            }
        };
    }
}
