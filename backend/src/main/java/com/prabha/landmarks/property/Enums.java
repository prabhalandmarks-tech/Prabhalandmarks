package com.prabha.landmarks.property;

/** Listing enums. Kept together for discoverability. */
public final class Enums {

    private Enums() {}

    public enum Division { SALES, RENTALS }

    public enum Category { RESIDENTIAL, COMMERCIAL }

    public enum ListingStatus { DRAFT, PUBLISHED, UNPUBLISHED }

    public enum Availability { AVAILABLE, UNDER_OFFER, SOLD, RENTED, COMING_SOON }

    public enum Furnishing { UNFURNISHED, SEMI_FURNISHED, FULLY_FURNISHED }

    public enum ConstructionStatus { READY_TO_MOVE, UNDER_CONSTRUCTION, NEW_LAUNCH }

    public enum AreaUnit { SQFT, SQYD, SQM, ACRE, GUNTA }
}
