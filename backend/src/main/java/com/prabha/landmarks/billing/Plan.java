/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

/** A plan an owner buys to list properties (Bronze, Silver, Gold...). Edited by the Super Admin. */
@Entity
@Table(name = "subscription_plans")
@Getter
@Setter
public class Plan {

    public enum Tier { BRONZE, SILVER, GOLD, PLATINUM }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String tagline;
    @Enumerated(EnumType.STRING) private Tier tier;
    private int priceRupees;
    private int durationDays;
    private int maxListings;
    /** One feature per line. */
    private String features;
    private boolean popular;
    private boolean active = true;
    private int sortOrder;

    @CreationTimestamp private Instant createdAt;
    @UpdateTimestamp private Instant updatedAt;
}
