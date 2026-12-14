/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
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
    /** Clicked "unsubscribe" in a marketing email: no more offers and updates by email. */
    private boolean marketingOptOut;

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
