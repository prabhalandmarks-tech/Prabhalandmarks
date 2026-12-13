/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SavedPropertyRepository extends JpaRepository<SavedProperty, Long> {

    @EntityGraph(attributePaths = "property")
    List<SavedProperty> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserIdAndPropertyId(Long userId, Long propertyId);

    @Query("select s.property.id from SavedProperty s where s.user.id = :userId")
    List<Long> propertyIds(@Param("userId") Long userId);

    @Modifying
    @Query("delete from SavedProperty s where s.user.id = :userId and s.property.id = :propertyId")
    int remove(@Param("userId") Long userId, @Param("propertyId") Long propertyId);
}
