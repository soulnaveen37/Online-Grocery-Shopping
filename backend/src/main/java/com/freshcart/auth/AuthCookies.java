package com.freshcart.auth;

import com.freshcart.config.AppProperties;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** FC_TOKEN: HttpOnly, SameSite=Lax, Path=/, Secure when APP_COOKIE_SECURE=true, Max-Age 3600. */
@Component
public class AuthCookies {

    public static final String TOKEN_COOKIE = "FC_TOKEN";

    private final boolean secure;
    private final long maxAgeSeconds;

    public AuthCookies(AppProperties props) {
        this.secure = props.cookie() != null && props.cookie().secure();
        this.maxAgeSeconds = props.jwt() == null ? 3600 : props.jwt().ttlSeconds();
    }

    public void set(HttpServletResponse response, String token) {
        response.addHeader(HttpHeaders.SET_COOKIE, build(token, Duration.ofSeconds(maxAgeSeconds)).toString());
    }

    public void clear(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, build("", Duration.ZERO).toString());
    }

    private ResponseCookie build(String value, Duration maxAge) {
        return ResponseCookie.from(TOKEN_COOKIE, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(maxAge)
                .build();
    }
}
