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

/** One plan purchase by an owner, with a copy of the plan as bought. */
@Entity
@Table(name = "subscriptions")
@Getter
@Setter
public class Subscription {

    public enum Status { PENDING, ACTIVE, EXPIRED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private Long planId;
    private String planName;
    @Enumerated(EnumType.STRING) private Plan.Tier tier;
    private long amountPaise;
    private int maxListings;
    private int durationDays;
    @Enumerated(EnumType.STRING) private Status status = Status.PENDING;

    @Column(name = "razorpay_order_id") private String orderId;
    @Column(name = "razorpay_payment_id") private String paymentId;
    /** upi, card, netbanking, wallet... or MANUAL when given by the admin. */
    private String method;
    private String note;

    private Instant startsAt;
    private Instant endsAt;
    private Instant paidAt;

    @CreationTimestamp private Instant createdAt;
    @UpdateTimestamp private Instant updatedAt;
}
