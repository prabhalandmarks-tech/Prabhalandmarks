/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.Enums.ListingStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PropertyRepository extends JpaRepository<Property, Long>, JpaSpecificationExecutor<Property> {

    Optional<Property> findByCode(String code);

    List<Property> findByDivisionAndStatusAndClosedAtNotNullOrderByClosedAtDesc(Division division, ListingStatus status,
                                                                             org.springframework.data.domain.Pageable page);

    long countByDivisionAndClosedAtNotNull(Division division);

    Optional<Property> findByCodeAndStatus(String code, ListingStatus status);

    long countByDivision(Division division);

    long countByCategory(Category category);

    long countByStatus(ListingStatus status);

    long countByFeaturedTrue();

    long countByDivisionAndStatus(Division division, ListingStatus status);

    long countByCategoryAndStatus(Category category, ListingStatus status);

    @Query(value = "select nextval('property_code_seq')", nativeQuery = true)
    long nextCodeSequence();

    @Modifying
    @Query("update Property p set p.viewCount = p.viewCount + 1 where p.id = :id")
    void incrementViews(@Param("id") Long id);

    @Modifying
    @Query("update Property p set p.viewCount = p.viewCount + :n where p.id = :id")
    void addViews(@Param("id") Long id, @Param("n") long n);

    /** Every locality and city that has a published listing, for instant type-ahead. */
    @Query("""
            select distinct p.locality, p.city from Property p
            where p.status = :status and p.locality is not null
            """)
    List<Object[]> publishedPlaces(@Param("status") ListingStatus status);

    interface LocationCount {
        String getLocality();
        String getCity();
        long getTotal();
    }

    @Query("""
            select p.locality as locality, p.city as city, count(p) as total
            from Property p
            where p.status = :status and p.locality is not null
            group by p.locality, p.city
            order by count(p) desc
            """)
    List<LocationCount> popularLocations(@Param("status") ListingStatus status, Pageable pageable);

    @Query("""
            select distinct p.locality from Property p
            where p.status = :status and p.locality is not null
              and lower(p.locality) like lower(concat(:q, '%'))
            order by p.locality
            """)
    List<String> suggestLocalities(@Param("status") ListingStatus status, @Param("q") String q, Pageable pageable);

    @Query("""
            select distinct p.city from Property p
            where p.status = :status and p.city is not null
              and lower(p.city) like lower(concat(:q, '%'))
            order by p.city
            """)
    List<String> suggestCities(@Param("status") ListingStatus status, @Param("q") String q, Pageable pageable);

    interface SitemapEntry {
        String getCode();
        java.time.Instant getUpdatedAt();
    }

    @Query("select p.code as code, p.updatedAt as updatedAt from Property p where p.status = :status order by p.updatedAt desc")
    List<SitemapEntry> sitemapEntries(@Param("status") ListingStatus status);

    List<Property> findByReviewStatusOrderBySubmittedAtAsc(Enums.ReviewStatus status);

    long countByReviewStatus(Enums.ReviewStatus status);

    long countByCreatedBy(Long createdBy);

    long countByCreatedByAndReviewStatus(Long createdBy, Enums.ReviewStatus status);

    /** Staff edits waiting for approval (JSON), so their new photos are not swept as unused. */
    @Query("select p.pendingChanges from Property p where p.pendingChanges is not null")
    List<String> pendingChangeTexts();

    @Query("select count(i) from PropertyImage i where i.url = :url")
    long countImageUses(@Param("url") String url);

    @Query("select i.url from PropertyImage i where i.url like '/uploads/%'")
    List<String> uploadedImageUrls();

    /** Listings that count against an owner's plan: on the website or waiting, and not yet sold or rented out. */
    @org.springframework.data.jpa.repository.Query("select count(p) from Property p where p.createdBy = :uid and p.status <> :off and p.availability not in :closed")
    long countOwnerListings(@org.springframework.data.repository.query.Param("uid") Long uid,
                            @org.springframework.data.repository.query.Param("off") Enums.ListingStatus off,
                            @org.springframework.data.repository.query.Param("closed") java.util.Collection<Enums.Availability> closed);

    /** Takes an owner's live listings off the website when the plan runs out. */
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update Property p set p.status = :off, p.pausedByPlan = true where p.createdBy = :uid and p.status = :live")
    int pauseOwnerListings(@org.springframework.data.repository.query.Param("uid") Long uid,
                           @org.springframework.data.repository.query.Param("live") Enums.ListingStatus live,
                           @org.springframework.data.repository.query.Param("off") Enums.ListingStatus off);

    /** Puts them back when the owner renews. */
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update Property p set p.status = :live, p.pausedByPlan = false where p.createdBy = :uid and p.pausedByPlan = true")
    int resumeOwnerListings(@org.springframework.data.repository.query.Param("uid") Long uid,
                            @org.springframework.data.repository.query.Param("live") Enums.ListingStatus live);
}
