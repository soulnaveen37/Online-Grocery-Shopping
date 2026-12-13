package com.freshcart.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cookie cookie, @DefaultValue("http://localhost:3000") String frontendUrl,
                            Admin admin, OAuth oauth, RateLimit rateLimit) {

    public record Jwt(String secret, @DefaultValue("3600") long ttlSeconds) {
    }

    public record Cookie(@DefaultValue("false") boolean secure) {
    }

    public record Admin(String email, String password) {
    }

    public record OAuth(Client google, Client github) {
    }

    public record Client(String clientId, String clientSecret) {
        public boolean configured() {
            return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
        }
    }

    public record RateLimit(@DefaultValue("5") int loginPerMinute, @DefaultValue("10") int registerPerMinute) {
    }

    public String frontendBase() {
        return frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }
}
