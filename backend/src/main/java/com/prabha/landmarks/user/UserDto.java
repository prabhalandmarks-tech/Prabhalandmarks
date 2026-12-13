package com.prabha.landmarks.user;

import java.time.Instant;

public record UserDto(Long id, String fullName, String mobile, String email, Role role, boolean active,
                      Instant createdAt, Instant lastLoginAt, String interest, boolean whatsappOptIn) {

    public static UserDto of(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getMobile(), u.getEmail(), u.getRole(), u.isActive(),
                u.getCreatedAt(), u.getLastLoginAt(), u.getInterest(), u.isWhatsappOptIn());
    }
}
