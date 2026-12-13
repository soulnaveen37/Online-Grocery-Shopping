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
    /** Failures per account across ALL client IPs (a spoofed/rotating IP can't give unlimited guesses). */
    private final SlidingWindowRateLimiter accountFailures = new SlidingWindowRateLimiter(10, 60_000, Clock.systemUTC());
    /** Failures per client IP across all accounts (credential stuffing). */
    private final SlidingWindowRateLimiter ipFailures = new SlidingWindowRateLimiter(30, 60_000, Clock.systemUTC());
    /** Global safety valves. */
    private final SlidingWindowRateLimiter globalFailures = new SlidingWindowRateLimiter(300, 60_000, Clock.systemUTC());
    private final SlidingWindowRateLimiter globalRegistrations = new SlidingWindowRateLimiter(60, 60_000, Clock.systemUTC());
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
        if (!registrations.tryAcquire(key) || !globalRegistrations.tryAcquire("all")) {
            throw ApiException.tooManyRequests("Too many sign-up attempts. Please wait a minute and try again.");
        }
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

    /**
     * Failed-login throttling (all windows are 1 minute): 5 per (IP, email), 10 per email from any IP, 30 per IP,
     * 300 globally. While limited even a correct password gets 429, so the limit can't be used as an oracle.
     */
    @Transactional(readOnly = true)
    public User login(String email, String password, String clientIp) {
        String normalized = normalizeEmail(email);
        String key = clientIp + "|" + normalized;
        if (loginFailures.isLimited(key) || accountFailures.isLimited(normalized)
                || ipFailures.isLimited(clientIp) || globalFailures.isLimited("all")) {
            throw ApiException.tooManyRequests("Too many login attempts. Please wait a minute and try again.");
        }
        User u = users.findByEmailIgnoreCase(normalized).orElse(null);
        String hash = u == null || u.getPasswordHash() == null ? dummyHash : u.getPasswordHash();
        boolean ok = passwordEncoder.matches(password, hash) && u != null && u.getPasswordHash() != null;
        if (!ok) {
            loginFailures.record(key);
            accountFailures.record(normalized);
            ipFailures.record(clientIp);
            globalFailures.record("all");
            throw ApiException.unauthorized("Invalid email or password.");
        }
        loginFailures.reset(key);
        return u;
    }
}
