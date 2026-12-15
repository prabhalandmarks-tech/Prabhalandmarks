/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.*;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "properties")
@Getter
@Setter
public class Property {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;
    private String title;
    private String description;

    @Enumerated(EnumType.STRING) private Division division;
    @Enumerated(EnumType.STRING) private Category category;
    private String propertyType;
    @Enumerated(EnumType.STRING) private ListingStatus status = ListingStatus.DRAFT;
    @Enumerated(EnumType.STRING) private Availability availability = Availability.AVAILABLE;
    /** When the listing was marked SOLD or RENTED (null while it is on the market). */
    private java.time.Instant closedAt;
    private boolean featured;

    // location
    private String locality;
    private String address;
    private String city;
    private String state;
    private String pincode;
    private BigDecimal latitude;
    private BigDecimal longitude;

    // pricing & size
    /** Sale price for SALES, monthly rent for RENTALS. */
    private BigDecimal price;
    private boolean priceNegotiable;
    private BigDecimal area;
    @Enumerated(EnumType.STRING) private AreaUnit areaUnit;
    private BigDecimal plotArea;
    private BigDecimal builtUpArea;
    private String plotDimensions;

    // configuration
    private Integer bedrooms;
    private Integer bathrooms;
    private Integer balconies;
    private Integer floors;
    private Integer floorNumber;
    private String facing;
    @Enumerated(EnumType.STRING) private ConstructionStatus constructionStatus;
    private LocalDate possessionDate;
    private Integer ageYears;
    private String officeConfig;
    private String parking;

    // rental specifics
    private BigDecimal securityDeposit;
    private BigDecimal maintenanceCharges;
    @Enumerated(EnumType.STRING) private Furnishing furnishing;
    private Integer leaseDurationMonths;
    private LocalDate availableFrom;
    private String tenantPreference;

    // approvals & documents
    private String approvalAuthority;
    private String approvalType;
    private String approvalNumber;
    private String reraNumber;
    private String documentationDetails;

    private long viewCount;
    private Instant publishedAt;
    private Long createdBy;
    /** An owner listing taken off the website because the owner's plan ran out. */
    private boolean pausedByPlan;

    // review of staff work
    @Enumerated(EnumType.STRING) private ReviewStatus reviewStatus = ReviewStatus.APPROVED;
    private String reviewNote;
    /** A staff edit of a live listing, as JSON, waiting for approval. */
    private String pendingChanges;
    private Instant submittedAt;

    // owner contact (optional); shown on the website only when ownerContactPublic is on
    private String ownerName;
    private String ownerPhone;
    private String ownerEmail;
    private boolean ownerContactPublic;

    @CreationTimestamp private Instant createdAt;
    @UpdateTimestamp private Instant updatedAt;

    @OneToMany(mappedBy = "property", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<PropertyImage> images = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "property_amenities", joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "amenity")
    private Set<String> amenities = new LinkedHashSet<>();

    /** Values for the admin-defined fields of this listing's type (field key → value). */
    @ElementCollection
    @CollectionTable(name = "property_custom_values", joinColumns = @JoinColumn(name = "property_id"))
    @MapKeyColumn(name = "field_key")
    @Column(name = "field_value")
    private java.util.Map<String, String> customValues = new java.util.LinkedHashMap<>();

    @ElementCollection
    @CollectionTable(name = "property_highlights", joinColumns = @JoinColumn(name = "property_id"))
    @OrderColumn(name = "idx")
    @Column(name = "highlight")
    private List<String> highlights = new ArrayList<>();

    public String coverUrl() {
        return images.stream().filter(PropertyImage::isCover).findFirst()
                .or(() -> images.stream().findFirst())
                .map(PropertyImage::getUrl).orElse(null);
    }
}
