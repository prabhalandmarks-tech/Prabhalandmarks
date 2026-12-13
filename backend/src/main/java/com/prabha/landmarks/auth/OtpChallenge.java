package com.prabha.landmarks.auth;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@Entity
@Table(name = "otp_challenges")
@Getter
@Setter
public class OtpChallenge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String mobile;

    /** SHA-256 of (pepper + mobile + code). The plain OTP is never stored. */
    private String codeHash;

    private Instant expiresAt;
    private int attempts;
    private boolean consumed;

    @CreationTimestamp
    private Instant createdAt;
}
