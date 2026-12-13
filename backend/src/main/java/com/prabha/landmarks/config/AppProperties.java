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

    public record Admin(String email, String password, String name) {}

    public record Otp(boolean devMode, String provider, int ttlSeconds, int maxAttempts, int length, Msg91 msg91) {}

    public record Msg91(String authKey, String templateId) {}

    public record Mail(String from, String fromName) {}

    public record Storage(String dir, long maxFileSizeBytes) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Seed(boolean demoData) {}
}
