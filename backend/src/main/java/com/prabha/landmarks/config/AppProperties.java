/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String frontendUrl,
        Jwt jwt,
        Admin admin,
        Otp otp,
        Mail mail,
        Storage storage,
        Cors cors,
        Seed seed
) {
    public record Jwt(String secret, long userTtlHours, long adminTtlHours) {}

    /** resetPassword: when true, the existing Super Admin's password is set to {@code password} on start-up. */
    public record Admin(String email, String password, String name, boolean resetPassword) {}

    public record Otp(boolean devMode, String provider, int ttlSeconds, int maxAttempts, int length, Msg91 msg91) {}

    public record Msg91(String authKey, String templateId) {}

    public record Mail(String from, String fromName) {}

    public record Storage(String dir, long maxFileSizeBytes) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Seed(boolean demoData) {}
}
