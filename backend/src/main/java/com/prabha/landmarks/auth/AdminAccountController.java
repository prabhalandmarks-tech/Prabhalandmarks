/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.auth;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.RateLimiter;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

/** Lets the signed-in Super Admin change their own password from the console. */
@RestController
@RequestMapping("/api/admin/account")
public class AdminAccountController {

    public record ChangePassword(@NotBlank String currentPassword,
                                 @NotBlank @Size(min = 10, max = 100) String newPassword) {}

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;
    private final AuditService audit;

    public AdminAccountController(UserRepository users, PasswordEncoder passwordEncoder,
                                  RateLimiter rateLimiter, AuditService audit) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
    }

    @PutMapping("/password")
    @Transactional
    public void changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePassword req) {
        Long id = JwtService.userId(jwt);
        rateLimiter.check("admin-pwd:" + id, 5, Duration.ofMinutes(15));
        User user = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "WRONG_PASSWORD", "Current password is incorrect");
        }
        String pwd = req.newPassword();
        if (!pwd.matches(".*[A-Za-z].*") || !pwd.matches(".*\\d.*")) {
            throw ApiException.badRequest("WEAK_PASSWORD", "Use at least 10 characters with both letters and numbers");
        }
        if (passwordEncoder.matches(pwd, user.getPasswordHash())) {
            throw ApiException.badRequest("SAME_PASSWORD", "The new password must be different from the current one");
        }
        user.setPasswordHash(passwordEncoder.encode(pwd));
        rateLimiter.reset("admin-pwd:" + id);
        audit.log("ADMIN_PASSWORD_CHANGED", "USER", id, "Password changed");
    }
}
