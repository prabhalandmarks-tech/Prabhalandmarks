package com.prabha.landmarks.user;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String fullName;
    private String mobile;
    private String email;
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    private Role role;

    private boolean active = true;
    private Instant lastLoginAt;

    /** BUY, RENT, SELL or LET_OUT, chosen at sign-up (optional). */
    private String interest;
    /** When the customer accepted the terms and privacy policy. */
    private Instant consentAt;
    /** Agreed to receive property updates on WhatsApp. */
    private boolean whatsappOptIn;

    // staff (employee) details, filled in by the Super Admin when onboarding
    private String designation;
    private String employeeCode;
    private String panNumber;
    private String aadhaarNumber;
    private String address;
    private java.time.LocalDate joinedOn;
    private Long createdBy;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public boolean isAdmin() {
        return role == Role.ADMIN || role == Role.SUPER_ADMIN;
    }

    public boolean isStaff() {
        return role == Role.STAFF;
    }

    /** Admins and staff sign in to the console with email + password. */
    public boolean canUseConsole() {
        return isAdmin() || isStaff();
    }
}
