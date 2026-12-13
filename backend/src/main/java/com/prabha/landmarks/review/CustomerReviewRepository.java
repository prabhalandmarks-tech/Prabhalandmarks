/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.review;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface CustomerReviewRepository extends JpaRepository<CustomerReview, Long> {

    List<CustomerReview> findAllByOrderByCreatedAtDesc();

    List<CustomerReview> findByPublishedTrueOrderByCreatedAtDesc(Pageable page);

    long countByPublishedTrue();

    @Query("select avg(r.rating) from CustomerReview r where r.published = true")
    Double averagePublishedRating();
}
