package com.freshcart.user;

import com.freshcart.common.ApiException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class UserService {

    private final UserRepository users;
    private final UserAddressRepository addresses;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository users, UserAddressRepository addresses, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.addresses = addresses;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public User get(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.unauthorized("Account not found."));
    }

    @Transactional
    public UserDto updateProfile(Long id, String name, String phone) {
        User u = get(id);
        u.setName(name.trim());
        u.setPhone(phone == null || phone.isBlank() ? null : phone.trim());
        return UserDto.of(u);
    }

    @Transactional(readOnly = true)
    public Optional<AddressDto> address(Long userId) {
        return addresses.findByUserId(userId).map(UserAddress::toDto);
    }

    @Transactional
    public AddressDto saveAddress(Long userId, AddressDto dto) {
        UserAddress a = addresses.findByUserId(userId).orElseGet(() -> new UserAddress(userId));
        a.apply(dto);
        return addresses.save(a).toDto();
    }

    @Transactional
    public User changePassword(Long id, String current, String next) {
        User u = get(id);
        if (u.getProvider() != AuthProvider.LOCAL || u.getPasswordHash() == null) {
            throw ApiException.badRequest("Password change is only available for email/password accounts.");
        }
        if (!passwordEncoder.matches(current, u.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        u.setPasswordHash(passwordEncoder.encode(next));
        u.revokeTokens();
        return users.saveAndFlush(u);
    }
}
