/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class PropertyDtos {

    private PropertyDtos() {}

    public record ImageDto(Long id, String url, String caption, boolean cover) {}

    /** An admin-defined extra field of a property type. */
    public record FieldDto(String key, String label, CustomFieldDef.FieldType type, List<String> options, String unit,
                           boolean required, boolean filterable) {
        public static FieldDto of(CustomFieldDef f) {
            List<String> opts = f.getOptions() == null || f.getOptions().isBlank() ? List.of()
                    : List.of(f.getOptions().split("\\|"));
            return new FieldDto(f.getFieldKey(), f.getLabel(), f.getFieldType(), opts, f.getUnit(), f.isRequired(), f.isFilterable());
        }
    }

    public record TypeDto(Long id, Division division, Category category, String code, String label, String description,
                          boolean hasRooms, boolean isLand, boolean isOffice, boolean active, int sortOrder,
                          List<FieldDto> fields) {
        public static TypeDto of(PropertyTypeDef t) {
            return new TypeDto(t.getId(), t.getDivision(), t.getCategory(), t.getCode(), t.getLabel(), t.getDescription(),
                    t.isHasRooms(), t.isLand(), t.isOffice(), t.isActive(), t.getSortOrder(),
                    t.getFields().stream().map(FieldDto::of).toList());
        }
    }

    /** A filled-in extra field, ready to display. */
    public record CustomFieldValue(String key, String label, CustomFieldDef.FieldType type, String value, String unit) {}

    /** Compact listing card. */
    /** A listing marked SOLD or RENTED, with when that happened. */
    public record RecentDeal(PropertyCard property, java.time.Instant closedAt) {}

    public record PropertyCard(
            Long id, String code, String title, Division division, Category category,
            String propertyType, String propertyTypeLabel,
            String locality, String city,
            BigDecimal price, boolean priceNegotiable, BigDecimal securityDeposit,
            BigDecimal area, AreaUnit areaUnit, Integer bedrooms, Integer bathrooms,
            Furnishing furnishing, Availability availability, ConstructionStatus constructionStatus,
            String approvalAuthority, boolean featured, ListingStatus status,
            String coverImage, int imageCount, List<String> highlights,
            long viewCount, Instant publishedAt, Instant updatedAt,
            ReviewStatus reviewStatus, boolean hasPendingChanges
    ) {}

    /** Full detail page. */
    public record PropertyDetail(
            Long id, String code, String title, String description,
            Division division, Category category, String propertyType, String propertyTypeLabel,
            boolean hasRooms, boolean isLand, boolean isOffice,
            ListingStatus status, Availability availability, boolean featured,
            String locality, String address, String city, String state, String pincode,
            BigDecimal latitude, BigDecimal longitude,
            BigDecimal price, boolean priceNegotiable, BigDecimal area, AreaUnit areaUnit,
            BigDecimal plotArea, BigDecimal builtUpArea, String plotDimensions,
            Integer bedrooms, Integer bathrooms, Integer balconies, Integer floors, Integer floorNumber,
            String facing, ConstructionStatus constructionStatus, LocalDate possessionDate, Integer ageYears,
            String officeConfig, String parking,
            BigDecimal securityDeposit, BigDecimal maintenanceCharges, Furnishing furnishing,
            Integer leaseDurationMonths, LocalDate availableFrom, String tenantPreference,
            String approvalAuthority, String approvalType, String approvalNumber, String reraNumber,
            String documentationDetails,
            List<ImageDto> images, List<String> amenities, List<String> highlights,
            List<CustomFieldValue> customFields, Map<String, String> customValues,
            long viewCount, Instant publishedAt, Instant createdAt, Instant updatedAt,
            ReviewStatus reviewStatus, String reviewNote, Instant submittedAt,
            /** Owner contact. On the public website these are empty unless ownerContactPublic is on. */
            String ownerName, String ownerPhone, String ownerEmail, boolean ownerContactPublic,
            /** A staff edit waiting for approval (console only). */
            PropertyRequest pendingChanges
    ) {}

    public record ImageInput(@NotBlank @Size(max = 600) String url, @Size(max = 160) String caption, boolean cover) {}

    /** Admin create / update payload. Publishing rules are enforced in the service. */
    public record PropertyRequest(
            @NotBlank(message = "Title is required") @Size(min = 5, max = 160) String title,
            @Size(max = 8000) String description,
            @NotNull(message = "Select a division") Division division,
            @NotNull(message = "Select a category") Category category,
            @NotBlank(message = "Select a property type") String propertyType,
            Availability availability,
            Boolean featured,
            @Size(max = 120) String locality,
            @Size(max = 255) String address,
            @Size(max = 80) String city,
            @Size(max = 80) String state,
            @Pattern(regexp = "^$|^\\d{6}$", message = "PIN code must be 6 digits") String pincode,
            @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
            @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
            @PositiveOrZero BigDecimal price,
            Boolean priceNegotiable,
            @PositiveOrZero BigDecimal area,
            AreaUnit areaUnit,
            @PositiveOrZero BigDecimal plotArea,
            @PositiveOrZero BigDecimal builtUpArea,
            @Size(max = 40) String plotDimensions,
            @Min(0) @Max(20) Integer bedrooms,
            @Min(0) @Max(20) Integer bathrooms,
            @Min(0) @Max(20) Integer balconies,
            @Min(0) @Max(200) Integer floors,
            @Min(-5) @Max(200) Integer floorNumber,
            @Size(max = 20) String facing,
            ConstructionStatus constructionStatus,
            LocalDate possessionDate,
            @Min(0) @Max(200) Integer ageYears,
            @Size(max = 200) String officeConfig,
            @Size(max = 80) String parking,
            @PositiveOrZero BigDecimal securityDeposit,
            @PositiveOrZero BigDecimal maintenanceCharges,
            Furnishing furnishing,
            @Min(0) @Max(240) Integer leaseDurationMonths,
            LocalDate availableFrom,
            @Size(max = 120) String tenantPreference,
            @Size(max = 40) String approvalAuthority,
            @Size(max = 80) String approvalType,
            @Size(max = 80) String approvalNumber,
            @Size(max = 80) String reraNumber,
            @Size(max = 4000) String documentationDetails,
            @Valid @Size(max = 40, message = "Up to 40 images") List<ImageInput> images,
            @Size(max = 40) List<@NotBlank @Size(max = 60) String> amenities,
            @Size(max = 10) List<@NotBlank @Size(max = 160) String> highlights,
            /** Values for the type's extra fields, by field key. Null leaves them unchanged. */
            @Size(max = 40) Map<@Size(max = 40) String, @Size(max = 300) String> customValues,
            /** Optional owner contact, for listings the owner handles directly. */
            @Size(max = 120) String ownerName,
            @Pattern(regexp = "^$|^\\+?[0-9 ]{10,16}$", message = "Owner phone must be a valid number") String ownerPhone,
            @Email(message = "Owner email is not valid") @Size(max = 160) String ownerEmail,
            /** Show the owner's contact on the website. Off by default. */
            Boolean ownerContactPublic,
            /** DRAFT or PUBLISHED. Defaults to DRAFT. */
            ListingStatus status
    ) {}
}
