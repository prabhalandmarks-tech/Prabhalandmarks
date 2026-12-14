/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.marketing;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

/** An offer or update from the admin: shown on the home page and optionally emailed to customers. */
@Entity
@Table(name = "marketing_posts")
@Getter
@Setter
public class MarketingPost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String body;
    private String imageUrl;
    private String ctaLabel;
    private String ctaUrl;
    /** Short label on the card, e.g. "Offer", "New launch", "Event". */
    private String tag;
    private boolean published = true;

    private Instant emailedAt;
    private int emailSent;
    private int emailFailed;

    @CreationTimestamp private Instant createdAt;
    @UpdateTimestamp private Instant updatedAt;
}
