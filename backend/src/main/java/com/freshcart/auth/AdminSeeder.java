package com.freshcart.auth;

import com.freshcart.config.AppProperties;
import com.freshcart.user.AuthProvider;
import com.freshcart.user.Role;
import com.freshcart.user.User;
import com.freshcart.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates or updates the ADMIN account from ADMIN_EMAIL / ADMIN_PASSWORD when both are set. */
@Component
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties props;

    public AdminSeeder(UserRepository users, PasswordEncoder passwordEncoder, AppProperties props) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        var admin = props.admin();
        if (admin == null || admin.email() == null || admin.email().isBlank()
                || admin.password() == null || admin.password().isBlank()) {
            log.info("ADMIN_EMAIL/ADMIN_PASSWORD not set: no admin account seeded.");
            return;
        }
        if (admin.password().length() < 8) {
            log.warn("ADMIN_PASSWORD is shorter than 8 characters: admin account not seeded.");
            return;
        }
        String email = AuthService.normalizeEmail(admin.email());
        User u = users.findByEmailIgnoreCase(email).orElseGet(User::new);
        boolean created = u.getId() == null;
        if (created) {
            u.setEmail(email);
            u.setName("Store Admin");
            u.setProvider(AuthProvider.LOCAL);
        }
        u.setRole(Role.ADMIN);
        if (u.getPasswordHash() == null || !passwordEncoder.matches(admin.password(), u.getPasswordHash())) {
            u.setPasswordHash(passwordEncoder.encode(admin.password()));
        }
        users.save(u);
        log.info("{} admin account {}", created ? "Created" : "Updated", email);
    }
}
