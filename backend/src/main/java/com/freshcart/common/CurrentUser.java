package com.freshcart.common;

import org.springframework.security.oauth2.jwt.Jwt;

public final class CurrentUser {

    private CurrentUser() {
    }

    public static Long id(Jwt jwt) {
        if (jwt == null) {
            throw ApiException.unauthorized("Authentication required.");
        }
        return Long.valueOf(jwt.getSubject());
    }

    public static boolean isAdmin(Jwt jwt) {
        Object roles = jwt.getClaim("roles");
        return roles instanceof java.util.Collection<?> c && c.contains("ADMIN");
    }
}
