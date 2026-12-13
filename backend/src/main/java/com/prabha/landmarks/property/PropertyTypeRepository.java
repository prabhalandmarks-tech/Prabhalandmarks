/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PropertyTypeRepository extends JpaRepository<PropertyTypeDef, Long> {

    /** All types with their extra fields, in one query (safe to use outside a transaction). */
    @EntityGraph(attributePaths = "fields")
    List<PropertyTypeDef> findAllByOrderByDivisionAscCategoryDescSortOrderAsc();

    Optional<PropertyTypeDef> findByDivisionAndCategoryAndCode(Division division, Category category, String code);

    boolean existsByDivisionAndCategoryAndCode(Division division, Category category, String code);
}
