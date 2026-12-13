package com.freshcart.auth;

import com.freshcart.user.AuthProvider;
import com.freshcart.user.Role;
import com.freshcart.user.User;
import com.freshcart.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** First social login creates the account; an existing account with the same email is linked. */
@Service
public class OAuthAccountService {

    private final UserRepository users;

    public OAuthAccountService(UserRepository users) {
        this.users = users;
    }

    @Transactional
    public User upsert(AuthProvider provider, String providerId, String email, String name, String avatarUrl) {
        String normalized = AuthService.normalizeEmail(email);
        User u = users.findByEmailIgnoreCase(normalized).orElse(null);
        if (u == null) {
            u = new User();
            u.setEmail(normalized);
            u.setName(name == null || name.isBlank() ? normalized.substring(0, normalized.indexOf('@')) : name);
            u.setRole(Role.USER);
            u.setProvider(provider);
            u.setProviderId(providerId);
            u.setAvatarUrl(avatarUrl);
            return users.saveAndFlush(u);
        }
        if (u.getProviderId() == null && u.getProvider() == provider) {
            u.setProviderId(providerId);
        }
        if (u.getAvatarUrl() == null && avatarUrl != null) {
            u.setAvatarUrl(avatarUrl);
        }
        return u;
    }
}
