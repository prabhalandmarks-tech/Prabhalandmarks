/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "enquiries")
@Getter
@Setter
public class Enquiry {

    public enum Type { PROPERTY, GENERAL }

    public enum Status { NEW, CONTACTED, SITE_VISIT, CLOSED }

    public enum NotificationStatus { PENDING, SENT, FAILED, SKIPPED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private Type type = Type.PROPERTY;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "property_id")
    private Property property;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    // snapshot of the contact details at enquiry time
    private String name;
    private String mobile;
    private String email;
    private String message;

    @Enumerated(EnumType.STRING)
    private Status status = Status.NEW;

    private String adminNote;

    @Enumerated(EnumType.STRING)
    private NotificationStatus notificationStatus = NotificationStatus.PENDING;

    private String notificationError;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}
