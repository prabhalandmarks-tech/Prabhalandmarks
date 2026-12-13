/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface OtpChallengeRepository extends JpaRepository<OtpChallenge, Long> {

    Optional<OtpChallenge> findTopByMobileAndConsumedFalseOrderByCreatedAtDesc(String mobile);

    Optional<OtpChallenge> findTopByMobileOrderByCreatedAtDesc(String mobile);

    @Modifying
    @Query("update OtpChallenge o set o.consumed = true where o.mobile = :mobile and o.consumed = false")
    int consumeAll(@Param("mobile") String mobile);

    @Modifying
    @Query("delete from OtpChallenge o where o.createdAt < :before")
    int purgeOlderThan(@Param("before") Instant before);
}
