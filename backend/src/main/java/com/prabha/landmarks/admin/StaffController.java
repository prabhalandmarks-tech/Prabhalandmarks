/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.admin;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.auth.JwtService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.property.Enums.ReviewStatus;
import com.prabha.landmarks.property.PropertyRepository;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

/**
 * Staff (employees) onboarded by the Super Admin. Staff sign in to the console with email + password
 * and can only add or edit their own listings; every change waits for admin approval.
 */
@RestController
@RequestMapping("/api/admin/staff")
public class StaffController {

    private static final String PAN = "^[A-Z]{5}[0-9]{4}[A-Z]$";
    private static final String AADHAAR = "^[2-9][0-9]{11}$";

    public record StaffRequest(
            @NotBlank(message = "Name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Email is not valid") @Size(max = 160) String email,
            @NotBlank(message = "Mobile is required") @Pattern(regexp = "^[6-9]\\d{9}$", message = "Mobile must be 10 digits") String mobile,
            @Size(max = 80) String designation,
            @Size(max = 30) String employeeCode,
            @NotBlank(message = "PAN is required") String panNumber,
            /** 12 digits. Blank on edit keeps the number on file. */
            String aadhaarNumber,
            @Size(max = 255) String address,
            LocalDate joinedOn,
            /** Required for a new staff member; on edit, blank keeps the current password. */
            @Size(max = 100) String password) {}

    public record StaffDto(Long id, String fullName, String email, String mobile, String designation,
                           String employeeCode, String panNumber, String aadhaarLast4, String address,
                           LocalDate joinedOn, boolean active, Instant lastLoginAt, Instant createdAt,
                           long listings, long pending) {}

    public record ActiveChange(boolean active) {}

    private final UserRepository users;
    private final PropertyRepository properties;
    private final PasswordEncoder encoder;
    private final AuditService audit;

    public StaffController(UserRepository users, PropertyRepository properties, PasswordEncoder encoder, AuditService audit) {
        this.users = users;
        this.properties = properties;
        this.encoder = encoder;
        this.audit = audit;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<StaffDto> list() {
        return users.findByRole(Role.STAFF, Sort.by(Sort.Direction.DESC, "createdAt")).stream().map(this::dto).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public StaffDto create(@Valid @RequestBody StaffRequest req, @AuthenticationPrincipal Jwt jwt) {
        if (blank(req.password())) throw ApiException.badRequest("PASSWORD_REQUIRED", "Set a password for the new staff member");
        if (blank(req.aadhaarNumber())) throw ApiException.badRequest("AADHAAR_REQUIRED", "Aadhaar number is required");
        User u = new User();
        u.setRole(Role.STAFF);
        u.setCreatedBy(JwtService.userId(jwt));
        apply(u, req);
        u = users.save(u);
        audit.log("STAFF_CREATED", "USER", u.getId(), u.getFullName() + " <" + u.getEmail() + ">");
        return dto(u);
    }

    @PutMapping("/{id}")
    @Transactional
    public StaffDto update(@PathVariable Long id, @Valid @RequestBody StaffRequest req) {
        User u = load(id);
        apply(u, req);
        audit.log("STAFF_UPDATED", "USER", id, u.getFullName() + (blank(req.password()) ? "" : " (password reset)"));
        return dto(u);
    }

    @PatchMapping("/{id}/active")
    @Transactional
    public StaffDto setActive(@PathVariable Long id, @RequestBody ActiveChange body) {
        User u = load(id);
        u.setActive(body.active());
        audit.log(body.active() ? "STAFF_ACTIVATED" : "STAFF_DEACTIVATED", "USER", id, u.getFullName());
        return dto(u);
    }

    private User load(Long id) {
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound("Staff member"));
        if (!u.isStaff()) throw ApiException.notFound("Staff member");
        return u;
    }

    private void apply(User u, StaffRequest r) {
        String email = r.email().trim().toLowerCase(Locale.ROOT);
        users.findByEmailIgnoreCase(email).filter(o -> !o.getId().equals(u.getId())).ifPresent(o -> {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "Another account already uses this email");
        });
        String mobile = r.mobile().trim();
        users.findByMobile(mobile).filter(o -> !o.getId().equals(u.getId())).ifPresent(o -> {
            throw new ApiException(HttpStatus.CONFLICT, "MOBILE_TAKEN", "Another account already uses this mobile number");
        });
        String pan = r.panNumber().trim().toUpperCase(Locale.ROOT);
        if (!pan.matches(PAN)) throw ApiException.badRequest("INVALID_PAN", "PAN must look like ABCDE1234F");
        if (!blank(r.aadhaarNumber())) {
            String aadhaar = r.aadhaarNumber().replaceAll("\\s", "");
            if (!aadhaar.matches(AADHAAR)) throw ApiException.badRequest("INVALID_AADHAAR", "Aadhaar must be 12 digits");
            u.setAadhaarNumber(aadhaar);
        }
        if (!blank(r.password())) {
            String pwd = r.password();
            if (pwd.length() < 10 || !pwd.matches(".*[A-Za-z].*") || !pwd.matches(".*\\d.*")) {
                throw ApiException.badRequest("WEAK_PASSWORD", "Use at least 10 characters with both letters and numbers");
            }
            u.setPasswordHash(encoder.encode(pwd));
        }
        u.setFullName(r.fullName().trim());
        u.setEmail(email);
        u.setMobile(mobile);
        u.setPanNumber(pan);
        u.setDesignation(trim(r.designation()));
        u.setEmployeeCode(trim(r.employeeCode()));
        u.setAddress(trim(r.address()));
        u.setJoinedOn(r.joinedOn());
    }

    private StaffDto dto(User u) {
        String a = u.getAadhaarNumber();
        return new StaffDto(u.getId(), u.getFullName(), u.getEmail(), u.getMobile(), u.getDesignation(),
                u.getEmployeeCode(), u.getPanNumber(), a == null || a.length() < 4 ? null : a.substring(a.length() - 4),
                u.getAddress(), u.getJoinedOn(), u.isActive(), u.getLastLoginAt(), u.getCreatedAt(),
                properties.countByCreatedBy(u.getId()),
                properties.countByCreatedByAndReviewStatus(u.getId(), ReviewStatus.PENDING));
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String trim(String s) {
        return blank(s) ? null : s.trim();
    }
}
