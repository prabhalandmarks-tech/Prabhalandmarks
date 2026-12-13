/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.user;

import java.time.Instant;

public record UserDto(Long id, String fullName, String mobile, String email, Role role, boolean active,
                      Instant createdAt, Instant lastLoginAt, String interest, boolean whatsappOptIn) {

    public static UserDto of(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getMobile(), u.getEmail(), u.getRole(), u.isActive(),
                u.getCreatedAt(), u.getLastLoginAt(), u.getInterest(), u.isWhatsappOptIn());
    }
}
