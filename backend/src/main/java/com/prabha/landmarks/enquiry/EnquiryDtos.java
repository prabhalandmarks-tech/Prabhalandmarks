/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import jakarta.validation.constraints.*;

import java.time.Instant;

public final class EnquiryDtos {

    private EnquiryDtos() {}

    public record PropertyRef(Long id, String code, String title, Division division, Category category,
                              String propertyType, String locality, String city, String coverImage) {}

    public record AdminEnquiryDto(Long id, Enquiry.Type type, String name, String mobile, String email, String message,
                                  Enquiry.Status status, String adminNote, Enquiry.NotificationStatus notificationStatus,
                                  String notificationError, Long userId, PropertyRef property,
                                  Instant createdAt, Instant updatedAt) {}

    public record MyEnquiryDto(Long id, String message, Enquiry.Status status, Instant createdAt, PropertyCard property) {}

    public record CreateEnquiry(@NotNull Long propertyId, @Size(max = 1000) String message) {}

    public record EnquiryResult(Long id, boolean duplicate, String message) {}

    public record ContactRequest(@NotBlank @Size(min = 2, max = 120) String name,
                                 @NotBlank @Size(max = 15) String mobile,
                                 @NotBlank @Email @Size(max = 160) String email,
                                 @NotBlank @Size(min = 5, max = 2000) String message,
                                 @Size(max = 20) String propertyCode) {}

    public record UpdateEnquiry(Enquiry.Status status, @Size(max = 2000) String adminNote) {}
}
