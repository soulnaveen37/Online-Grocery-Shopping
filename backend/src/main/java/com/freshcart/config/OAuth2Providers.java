package com.freshcart.config;

import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Builds OAuth2 client registrations only for providers whose client id AND secret are set.
 * Deliberately not a ClientRegistrationRepository bean, so with no providers there is no OAuth2 login at all.
 */
@Component
public class OAuth2Providers {

    public static final String REDIRECT_URI = "{baseUrl}/login/oauth2/code/{registrationId}";

    private final List<ClientRegistration> registrations = new ArrayList<>();

    public OAuth2Providers(AppProperties props) {
        AppProperties.OAuth oauth = props.oauth();
        if (oauth != null && oauth.google() != null && oauth.google().configured()) {
            registrations.add(CommonOAuth2Provider.GOOGLE.getBuilder("google")
                    .clientId(oauth.google().clientId())
                    .clientSecret(oauth.google().clientSecret())
                    .redirectUri(REDIRECT_URI)
                    .scope("openid", "profile", "email")
                    .build());
        }
        if (oauth != null && oauth.github() != null && oauth.github().configured()) {
            registrations.add(CommonOAuth2Provider.GITHUB.getBuilder("github")
                    .clientId(oauth.github().clientId())
                    .clientSecret(oauth.github().clientSecret())
                    .redirectUri(REDIRECT_URI)
                    .scope("read:user", "user:email")
                    .build());
        }
    }

    public List<String> enabled() {
        return registrations.stream().map(ClientRegistration::getRegistrationId).toList();
    }

    public Optional<InMemoryClientRegistrationRepository> repository() {
        return registrations.isEmpty() ? Optional.empty() : Optional.of(new InMemoryClientRegistrationRepository(registrations));
    }
}
