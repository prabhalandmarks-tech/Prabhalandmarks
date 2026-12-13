package com.prabha.landmarks.notification;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "notification_logs")
@Getter
@Setter
public class NotificationLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String channel;
    private String recipient;
    private String subject;
    private String status;
    private String error;
    private Long enquiryId;

    @CreationTimestamp
    private Instant createdAt;
}
