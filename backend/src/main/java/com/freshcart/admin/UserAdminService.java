package com.freshcart.admin;

import com.freshcart.auth.AuthService;
import com.freshcart.common.ApiException;
import com.freshcart.common.PageResponse;
import com.freshcart.order.OrderRepository;
import com.freshcart.user.AuthProvider;
import com.freshcart.user.Role;
import com.freshcart.user.User;
import com.freshcart.user.UserRepository;
import com.freshcart.user.Validation;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Admin-side user management: list customers/admins, change roles, create staff accounts. */
@Service
public class UserAdminService {

    private static final Logger log = LoggerFactory.getLogger(UserAdminService.class);

    private final UserRepository users;
    private final OrderRepository orders;
    private final PasswordEncoder passwordEncoder;

    public UserAdminService(UserRepository users, OrderRepository orders, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.orders = orders;
        this.passwordEncoder = passwordEncoder;
    }

    public record AdminUserDto(Long id, String name, String email, String phone, Role role, AuthProvider provider,
                               String avatarUrl, long orderCount, Instant createdAt) {
    }

    public record RoleRequest(@NotNull(message = "Role is required") Role role) {
    }

    public record CreateUserRequest(
            @NotBlank(message = "Name is required") @Size(max = 100, message = "Name is too long") String name,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") @Size(max = 255) String email,
            @NotBlank(message = "Password is required") @Pattern(regexp = Validation.PASSWORD, message = Validation.PASSWORD_MESSAGE) String password,
            @NotNull(message = "Role is required") Role role) {
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserDto> list(String q, Role role, Integer page, Integer size) {
        String pattern = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        Page<User> result = users.search(role, pattern,
                PageRequest.of(PageResponse.clampPage(page), PageResponse.clampSize(size, 10, 48)));
        Map<Long, Long> counts = new HashMap<>();
        if (!result.isEmpty()) {
            for (Object[] row : orders.countByUserIds(result.map(User::getId).getContent())) {
                counts.put((Long) row[0], (Long) row[1]);
            }
        }
        return PageResponse.of(result, u -> toDto(u, counts.getOrDefault(u.getId(), 0L)));
    }

    @Transactional
    public AdminUserDto changeRole(Long actingAdminId, Long userId, Role role) {
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found."));
        if (user.getId().equals(actingAdminId)) {
            throw ApiException.conflict("You can't change your own role. Ask another admin.");
        }
        if (user.getRole() == Role.ADMIN && role != Role.ADMIN && users.countByRole(Role.ADMIN) <= 1) {
            throw ApiException.conflict("The store needs at least one admin.");
        }
        Role previous = user.getRole();
        user.setRole(role);
        log.info("Admin {} changed role of user {} ({}) from {} to {}", actingAdminId, user.getId(), user.getEmail(), previous, role);
        return toDto(user, orderCount(user.getId()));
    }

    @Transactional
    public AdminUserDto create(Long actingAdminId, CreateUserRequest req) {
        String email = AuthService.normalizeEmail(req.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        User u = new User();
        u.setName(req.name().trim());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRole(req.role());
        u.setProvider(AuthProvider.LOCAL);
        users.save(u);
        log.info("Admin {} created {} account {} ({})", actingAdminId, req.role(), u.getId(), email);
        return toDto(u, 0);
    }

    private long orderCount(Long userId) {
        return orders.countByUserIds(java.util.List.of(userId)).stream().findFirst().map(r -> (Long) r[1]).orElse(0L);
    }

    private static AdminUserDto toDto(User u, long orderCount) {
        return new AdminUserDto(u.getId(), u.getName(), u.getEmail(), u.getPhone(), u.getRole(), u.getProvider(),
                u.getAvatarUrl(), orderCount, u.getCreatedAt());
    }
}
