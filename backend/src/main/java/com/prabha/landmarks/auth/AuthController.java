/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.auth;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.RateLimiter;
import com.prabha.landmarks.common.RequestUtils;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserDto;
import com.prabha.landmarks.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record OtpRequest(@NotBlank String mobile) {}

    public record OtpVerifyRequest(@NotBlank String mobile, @NotBlank String code,
                                   @Size(max = 120) String fullName, @Size(max = 160) String email,
                                   @Size(max = 10) String interest, Boolean acceptTerms, Boolean whatsappUpdates) {}

    public record MobileLoginRequest(@NotBlank @Size(max = 20) String mobile, @NotBlank @Size(max = 160) String email,
                                     @Size(max = 120) String fullName, @Size(max = 10) String interest,
                                     Boolean acceptTerms, Boolean whatsappUpdates) {}

    public record AdminLoginRequest(@NotBlank @Email String email, @NotBlank @Size(max = 100) String password) {}

    public record AuthResponse(String token, UserDto user) {}

    private final OtpService otpService;
    private final JwtService jwtService;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;
    private final AuditService audit;

    public AuthController(OtpService otpService, JwtService jwtService, UserRepository userRepo,
                          PasswordEncoder passwordEncoder, RateLimiter rateLimiter, AuditService audit) {
        this.otpService = otpService;
        this.jwtService = jwtService;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.audit = audit;
    }

    @PostMapping("/otp/request")
    public OtpService.OtpRequestResult requestOtp(@Valid @RequestBody OtpRequest req, HttpServletRequest http) {
        return otpService.request(req.mobile(), RequestUtils.clientIp(http));
    }

    @PostMapping("/otp/verify")
    public AuthResponse verifyOtp(@Valid @RequestBody OtpVerifyRequest req) {
        User user = otpService.verify(req.mobile(), req.code(),
                new OtpService.Registration(req.fullName(), req.email(), req.interest(), req.acceptTerms(), req.whatsappUpdates()));
        return new AuthResponse(jwtService.issue(user), UserDto.of(user));
    }

    /** Mobile-number sign-in used while OTP verification is switched off in Settings. */
    @PostMapping("/mobile/login")
    public AuthResponse mobileLogin(@Valid @RequestBody MobileLoginRequest req, HttpServletRequest http) {
        User user = otpService.mobileLogin(req.mobile(),
                new OtpService.Registration(req.fullName(), req.email(), req.interest(), req.acceptTerms(), req.whatsappUpdates()),
                RequestUtils.clientIp(http));
        return new AuthResponse(jwtService.issue(user), UserDto.of(user));
    }

    @PostMapping("/admin/login")
    @Transactional
    public AuthResponse adminLogin(@Valid @RequestBody AdminLoginRequest req, HttpServletRequest http) {
        String ip = RequestUtils.clientIp(http);
        String email = req.email().trim().toLowerCase();
        rateLimiter.check("admin-login:ip:" + ip, 20, Duration.ofMinutes(15));
        rateLimiter.check("admin-login:e:" + email, 8, Duration.ofMinutes(15));

        User user = userRepo.findByEmailIgnoreCase(email).orElse(null);
        boolean ok = user != null && user.canUseConsole() && user.isActive() && user.getPasswordHash() != null
                && passwordEncoder.matches(req.password(), user.getPasswordHash());
        if (!ok) {
            audit.logAs(user == null ? null : user.getId(), email, "ADMIN_LOGIN_FAILED", "Failed admin sign-in");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
        }
        rateLimiter.reset("admin-login:e:" + email);
        user.setLastLoginAt(Instant.now());
        audit.logAs(user.getId(), user.getFullName(), "ADMIN_LOGIN", "Signed in to admin panel");
        return new AuthResponse(jwtService.issue(user), UserDto.of(user));
    }
}
