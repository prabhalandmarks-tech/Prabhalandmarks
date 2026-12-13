/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

/** Listing enums. Kept together for discoverability. */
public final class Enums {

    private Enums() {}

    public enum Division { SALES, RENTALS }

    public enum Category { RESIDENTIAL, COMMERCIAL }

    public enum ListingStatus { DRAFT, PUBLISHED, UNPUBLISHED }

    /** Admin review of staff work. Admin-made listings are APPROVED straight away. */
    public enum ReviewStatus { APPROVED, PENDING, REJECTED }

    public enum Availability { AVAILABLE, UNDER_OFFER, SOLD, RENTED, COMING_SOON }

    public enum Furnishing { UNFURNISHED, SEMI_FURNISHED, FULLY_FURNISHED }

    public enum ConstructionStatus { READY_TO_MOVE, UNDER_CONSTRUCTION, NEW_LAUNCH }

    public enum AreaUnit { SQFT, SQYD, SQM, ACRE, GUNTA }
}
