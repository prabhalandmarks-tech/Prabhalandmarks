/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.auth;

import com.prabha.landmarks.notification.UserRegisteredEvent;
import org.springframework.context.ApplicationEventPublisher;
import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.RateLimiter;
import com.prabha.landmarks.common.RequestUtils;
import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.settings.SettingsService;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final Duration RESEND_COOLDOWN = Duration.ofSeconds(30);

    public record OtpRequestResult(int expiresInSeconds, int resendInSeconds, boolean registered, String devCode) {}

    private final OtpChallengeRepository otpRepo;
    private final UserRepository userRepo;
    private final SmsSender smsSender;
    private final RateLimiter rateLimiter;
    private final AppProperties props;
    private final AuditService audit;
    private final SettingsService settings;
    private final SecureRandom random = new SecureRandom();
    private final ApplicationEventPublisher events;

    public OtpService(OtpChallengeRepository otpRepo, UserRepository userRepo, SmsSender smsSender,
                      RateLimiter rateLimiter, AppProperties props, AuditService audit,
                      SettingsService settings, ApplicationEventPublisher events) {
        this.events = events;
        this.otpRepo = otpRepo;
        this.userRepo = userRepo;
        this.smsSender = smsSender;
        this.rateLimiter = rateLimiter;
        this.props = props;
        this.audit = audit;
        this.settings = settings;
        if (props.otp().devMode()) {
            log.warn("OTP dev-mode is ON: OTP codes are returned in API responses. Disable it in production (OTP_DEV_MODE=false).");
        }
    }

    @Transactional
    public OtpRequestResult request(String rawMobile, String ip) {
        String mobile = requireMobile(rawMobile);
        rateLimiter.check("otp-req:ip:" + ip, 15, Duration.ofHours(1));
        rateLimiter.check("otp-req:m:" + mobile, 5, Duration.ofMinutes(30));

        otpRepo.findTopByMobileOrderByCreatedAtDesc(mobile).ifPresent(last -> {
            if (last.getCreatedAt() != null && last.getCreatedAt().isAfter(Instant.now().minus(RESEND_COOLDOWN))) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "OTP_COOLDOWN",
                        "Please wait 30 seconds before requesting a new OTP.");
            }
        });

        otpRepo.consumeAll(mobile);
        String code = generateCode(props.otp().length());
        OtpChallenge ch = new OtpChallenge();
        ch.setMobile(mobile);
        ch.setCodeHash(hash(mobile, code));
        ch.setExpiresAt(Instant.now().plusSeconds(props.otp().ttlSeconds()));
        otpRepo.save(ch);

        smsSender.sendOtp(mobile, code);
        boolean registered = userRepo.findByMobile(mobile).isPresent();
        return new OtpRequestResult(props.otp().ttlSeconds(), (int) RESEND_COOLDOWN.toSeconds(), registered,
                props.otp().devMode() ? code : null);
    }

    /** Verifies the OTP and returns the logged-in (or newly registered) user. */
    @Transactional(noRollbackFor = ApiException.class)
    public User verify(String rawMobile, String code, Registration reg) {
        String mobile = requireMobile(rawMobile);
        rateLimiter.check("otp-verify:m:" + mobile, 10, Duration.ofMinutes(15));
        if (code == null || !code.matches("^\\d{4,8}$")) {
            throw ApiException.badRequest("OTP_INVALID", "Enter the OTP sent to your mobile");
        }

        OtpChallenge ch = otpRepo.findTopByMobileAndConsumedFalseOrderByCreatedAtDesc(mobile)
                .orElseThrow(() -> ApiException.badRequest("OTP_EXPIRED", "OTP expired. Please request a new one."));
        if (ch.getExpiresAt().isBefore(Instant.now())) {
            ch.setConsumed(true);
            throw ApiException.badRequest("OTP_EXPIRED", "OTP expired. Please request a new one.");
        }
        if (ch.getAttempts() >= props.otp().maxAttempts()) {
            ch.setConsumed(true);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "OTP_LOCKED", "Too many wrong attempts. Please request a new OTP.");
        }
        boolean ok = MessageDigest.isEqual(ch.getCodeHash().getBytes(StandardCharsets.UTF_8),
                hash(mobile, code).getBytes(StandardCharsets.UTF_8));
        if (!ok) {
            ch.setAttempts(ch.getAttempts() + 1);
            int left = props.otp().maxAttempts() - ch.getAttempts();
            throw ApiException.badRequest("OTP_INVALID",
                    left > 0 ? "Incorrect OTP. " + left + " attempt" + (left == 1 ? "" : "s") + " left." : "Incorrect OTP.");
        }

        User user = findOrRegister(mobile, reg, "Registered via mobile OTP");
        if (!user.isActive()) {
            ch.setConsumed(true);
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled. Please contact support.");
        }
        ch.setConsumed(true);
        user.setLastLoginAt(Instant.now());
        rateLimiter.reset("otp-verify:m:" + mobile);
        return user;
    }


    /** Details a new customer gives when creating an account. */
    public record Registration(String fullName, String email, String interest, Boolean acceptTerms, Boolean whatsappUpdates) {
        public static Registration of(String fullName, String email) {
            return new Registration(fullName, email, null, null, null);
        }
    }

    private static final java.util.Set<String> INTERESTS = java.util.Set.of("BUY", "RENT", "SELL", "LET_OUT");

    /** Whether customers must confirm their mobile number with an SMS OTP (Admin → Settings). */
    public boolean otpRequired() {
        return Boolean.parseBoolean(settings.get(SettingsService.OTP_REQUIRED, "false"));
    }

    /**
     * Sign-in without SMS, used while OTP verification is switched off in Settings.
     * The mobile number is mandatory. New customers also give their name and email; returning customers
     * confirm with the email they registered with, so a mobile number alone cannot open someone's account.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public User mobileLogin(String rawMobile, Registration reg, String ip) {
        if (otpRequired()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "OTP_REQUIRED", "Please sign in with the OTP sent to your mobile.");
        }
        String mobile = requireMobile(rawMobile);
        rateLimiter.check("mobile-login:ip:" + ip, 30, Duration.ofHours(1));
        rateLimiter.check("mobile-login:m:" + mobile, 8, Duration.ofMinutes(15));
        String mail = reg.email() == null ? "" : reg.email().trim().toLowerCase();
        if (!mail.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$")) {
            throw ApiException.badRequest("INVALID_EMAIL", "Please enter a valid email address");
        }
        User existing = userRepo.findByMobile(mobile).orElse(null);
        if (existing != null && (existing.getEmail() == null || !existing.getEmail().equalsIgnoreCase(mail))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "EMAIL_MISMATCH",
                    "This mobile number is registered with a different email. Enter the email you signed up with.");
        }
        User user = existing != null ? existing : findOrRegister(mobile, reg, "Registered with mobile number");
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled. Please contact support.");
        }
        user.setLastLoginAt(Instant.now());
        rateLimiter.reset("mobile-login:m:" + mobile);
        return user;
    }

    private User findOrRegister(String mobile, Registration reg, String how) {
        User user = userRepo.findByMobile(mobile).orElse(null);
        if (user == null) {
            String name = reg.fullName() == null ? "" : reg.fullName().trim().replaceAll("\\s+", " ");
            String mail = reg.email() == null ? "" : reg.email().trim().toLowerCase();
            if (name.length() < 2 || mail.isEmpty()) {
                // keep the OTP valid so the client can resend with registration details
                throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "REGISTRATION_REQUIRED",
                        "Please enter your name and email to complete registration.");
            }
            if (!mail.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]{2,}$")) {
                throw ApiException.badRequest("INVALID_EMAIL", "Please enter a valid email address");
            }
            if (!name.matches("^[\\p{L} .'-]{2,120}$")) {
                throw ApiException.badRequest("INVALID_NAME", "Please enter your name using letters only");
            }
            if (!Boolean.TRUE.equals(reg.acceptTerms())) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "TERMS_REQUIRED",
                        "Please accept the Terms and Privacy Policy to create your account.");
            }
            String interest = reg.interest() == null || reg.interest().isBlank() ? null : reg.interest().trim().toUpperCase();
            if (interest != null && !INTERESTS.contains(interest)) {
                throw ApiException.badRequest("INVALID_INTEREST", "Choose Buy, Rent, Sell or Rent out");
            }
            if (userRepo.findByEmailIgnoreCase(mail).isPresent()) {
                throw new ApiException(HttpStatus.CONFLICT, "EMAIL_IN_USE",
                        "This email is already registered with another mobile number.");
            }
            user = new User();
            user.setFullName(RequestUtils.truncate(name, 120));
            user.setEmail(mail);
            user.setMobile(mobile);
            user.setRole(Role.USER);
            user.setInterest(interest);
            user.setConsentAt(Instant.now());
            user.setWhatsappOptIn(Boolean.TRUE.equals(reg.whatsappUpdates()));
            user = userRepo.save(user);
            audit.logAs(user.getId(), user.getFullName(), "USER_REGISTERED", how);
            events.publishEvent(new UserRegisteredEvent(user.getId()));
        }
        return user;
    }

    private String requireMobile(String raw) {
        String mobile = RequestUtils.normalizeMobile(raw);
        if (!RequestUtils.isValidIndianMobile(mobile)) {
            throw ApiException.badRequest("INVALID_MOBILE", "Enter a valid 10-digit mobile number");
        }
        return mobile;
    }

    private String generateCode(int length) {
        int bound = (int) Math.pow(10, length);
        return String.format("%0" + length + "d", random.nextInt(bound));
    }

    private String hash(String mobile, String code) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] d = md.digest((props.jwt().secret() + ":" + mobile + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(d);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    @Scheduled(cron = "0 15 3 * * *")
    @Transactional
    public void purgeOld() {
        otpRepo.purgeOlderThan(Instant.now().minus(2, ChronoUnit.DAYS));
    }
}
