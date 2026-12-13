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

    /** True when the current authentication holds ROLE_ADMIN (resolved from the database on each request). */
    public static boolean isAdmin(org.springframework.security.core.Authentication auth) {
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
