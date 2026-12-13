/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** An extra field an admin adds to a property type, such as "Pets allowed" for rental flats. */
@Entity
@Table(name = "property_type_fields")
@Getter
@Setter
public class CustomFieldDef {

    public enum FieldType { TEXT, NUMBER, YES_NO, SELECT }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "type_id")
    private PropertyTypeDef type;

    /** Stable key the listing values are stored under; never changes after creation. */
    private String fieldKey;
    private String label;

    @Enumerated(EnumType.STRING)
    private FieldType fieldType;

    /** Choices for SELECT fields, separated by "|". */
    private String options;
    /** Shown after NUMBER values, e.g. "months". */
    private String unit;
    /** Must be filled in before the listing can be published. */
    private boolean required;
    /** Offered as a filter on the website's search pages (Yes/No and list fields only). */
    private boolean filterable;
    private int sortOrder;
}
