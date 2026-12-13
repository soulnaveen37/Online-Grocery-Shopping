package com.freshcart.auth;

import com.freshcart.common.ApiException;
import com.freshcart.config.AppProperties;
import com.freshcart.user.AuthProvider;
import com.freshcart.user.Role;
import com.freshcart.user.User;
import com.freshcart.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final SlidingWindowRateLimiter loginFailures;
    private final SlidingWindowRateLimiter registrations;
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, AppProperties props) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        int loginLimit = props.rateLimit() == null ? 5 : props.rateLimit().loginPerMinute();
        int registerLimit = props.rateLimit() == null ? 10 : props.rateLimit().registerPerMinute();
        this.loginFailures = new SlidingWindowRateLimiter(loginLimit, 60_000, Clock.systemUTC());
        this.registrations = new SlidingWindowRateLimiter(registerLimit, 60_000, Clock.systemUTC());
        this.dummyHash = passwordEncoder.encode("timing-equaliser-not-a-real-password-1");
    }

    public static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public User register(String name, String email, String password, String phone, String clientIp) {
        String key = "register|" + clientIp;
        if (registrations.isLimited(key)) {
            throw ApiException.tooManyRequests("Too many sign-up attempts. Please wait a minute and try again.");
        }
        registrations.record(key);
        String normalized = normalizeEmail(email);
        if (users.existsByEmailIgnoreCase(normalized)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        User u = new User();
        u.setName(name.trim());
        u.setEmail(normalized);
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setPhone(phone == null || phone.isBlank() ? null : phone.trim());
        u.setRole(Role.USER);
        u.setProvider(AuthProvider.LOCAL);
        return users.saveAndFlush(u);
    }

    /** 5 failed attempts per minute per (IP, email); while limited even a correct password gets 429. */
    @Transactional(readOnly = true)
    public User login(String email, String password, String clientIp) {
        String normalized = normalizeEmail(email);
        String key = clientIp + "|" + normalized;
        if (loginFailures.isLimited(key)) {
            throw ApiException.tooManyRequests("Too many login attempts. Please wait a minute and try again.");
        }
        User u = users.findByEmailIgnoreCase(normalized).orElse(null);
        String hash = u == null || u.getPasswordHash() == null ? dummyHash : u.getPasswordHash();
        boolean ok = passwordEncoder.matches(password, hash) && u != null && u.getPasswordHash() != null;
        if (!ok) {
            loginFailures.record(key);
            throw ApiException.unauthorized("Invalid email or password.");
        }
        loginFailures.reset(key);
        return u;
    }
}
