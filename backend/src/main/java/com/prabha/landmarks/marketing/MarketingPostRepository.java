/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.marketing;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface MarketingPostRepository extends JpaRepository<MarketingPost, Long> {

    List<MarketingPost> findAllByOrderByCreatedAtDesc();

    List<MarketingPost> findByPublishedTrueOrderByCreatedAtDesc(Pageable page);

    @Query("select p.imageUrl from MarketingPost p where p.imageUrl is not null")
    List<String> imageUrls();

    long countByImageUrl(String url);
}
