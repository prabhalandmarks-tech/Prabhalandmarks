/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/** A property sub-type such as "Villas" under Sales / Residential. Managed by admins. */
@Entity
@Table(name = "property_types")
@Getter
@Setter
public class PropertyTypeDef {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING) private Division division;
    @Enumerated(EnumType.STRING) private Category category;
    private String code;
    private String label;
    private String description;
    /** Shows bedrooms / bathrooms fields. */
    private boolean hasRooms;
    /** Shows plot dimensions; hides built-up fields. */
    private boolean isLand;
    /** Shows office configuration. */
    private boolean isOffice;
    private boolean active = true;
    private int sortOrder;

    /** Extra fields admins defined for this type, in display order. */
    @OneToMany(mappedBy = "type", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<CustomFieldDef> fields = new ArrayList<>();
}
