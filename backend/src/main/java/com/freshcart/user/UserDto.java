package com.freshcart.user;

public record UserDto(Long id, String name, String email, String phone, Role role, String avatarUrl, AuthProvider provider) {

    public static UserDto of(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getPhone(), u.getRole(), u.getAvatarUrl(), u.getProvider());
    }
}
