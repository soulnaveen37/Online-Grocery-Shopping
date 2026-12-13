package com.freshcart.message;

import java.time.Instant;

public record MessageDto(Long id, String name, String email, String subject, String body, boolean read, Instant createdAt) {

    public static MessageDto of(Message m) {
        return new MessageDto(m.getId(), m.getName(), m.getEmail(), m.getSubject(), m.getBody(), m.isRead(), m.getCreatedAt());
    }
}
