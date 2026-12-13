/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.property.Enums.*;
import jakarta.persistence.criteria.MapJoin;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Search filters bound from query parameters. */
public record PropertySearch(
        Division division,
        Category category,
        List<String> types,
        String q,
        String location,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal minArea,
        BigDecimal maxArea,
        Integer bedrooms,
        Integer bathrooms,
        Furnishing furnishing,
        Availability availability,
        ConstructionStatus constructionStatus,
        String approval,
        Boolean featured,
        ListingStatus status,
        String sort,
        /** Extra-field filters, each "key:value", e.g. cf=pets_allowed:true&cf=water_supply:24 hours */
        List<String> cf
) {

    private static final java.util.regex.Pattern FIELD_FILTER = java.util.regex.Pattern.compile("^([a-z0-9_]{1,40}):(.{1,60})$");
    private static final int MAX_FIELD_FILTERS = 8;

    /** @param publicOnly restricts to published listings and ignores the status filter */
    public Specification<Property> toSpecification(boolean publicOnly) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (publicOnly) p.add(cb.equal(root.get("status"), ListingStatus.PUBLISHED));
            else if (status != null) p.add(cb.equal(root.get("status"), status));
            if (division != null) p.add(cb.equal(root.get("division"), division));
            if (category != null) p.add(cb.equal(root.get("category"), category));
            if (types != null && !types.isEmpty()) p.add(root.get("propertyType").in(types));
            if (notBlank(q)) {
                String like = "%" + q.trim().toLowerCase() + "%";
                p.add(cb.or(
                        cb.like(cb.lower(root.<String>get("title")), like),
                        cb.like(cb.lower(root.<String>get("code")), like),
                        cb.like(cb.lower(root.<String>get("locality")), like),
                        cb.like(cb.lower(root.<String>get("city")), like),
                        cb.like(cb.lower(root.<String>get("address")), like)));
            }
            if (notBlank(location)) {
                String like = "%" + location.trim().toLowerCase() + "%";
                p.add(cb.or(
                        cb.like(cb.lower(root.<String>get("locality")), like),
                        cb.like(cb.lower(root.<String>get("city")), like),
                        cb.like(cb.lower(root.<String>get("pincode")), like)));
            }
            if (minPrice != null) p.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("price"), minPrice));
            if (maxPrice != null) p.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("price"), maxPrice));
            if (minArea != null) p.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("area"), minArea));
            if (maxArea != null) p.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("area"), maxArea));
            if (bedrooms != null) {
                p.add(bedrooms >= 4 ? cb.greaterThanOrEqualTo(root.<Integer>get("bedrooms"), bedrooms)
                        : cb.equal(root.<Integer>get("bedrooms"), bedrooms));
            }
            if (bathrooms != null) p.add(cb.greaterThanOrEqualTo(root.<Integer>get("bathrooms"), bathrooms));
            if (furnishing != null) p.add(cb.equal(root.get("furnishing"), furnishing));
            if (availability != null) p.add(cb.equal(root.get("availability"), availability));
            if (constructionStatus != null) p.add(cb.equal(root.get("constructionStatus"), constructionStatus));
            if (notBlank(approval)) p.add(cb.equal(cb.upper(root.<String>get("approvalAuthority")), approval.trim().toUpperCase()));
            if (Boolean.TRUE.equals(featured)) p.add(cb.isTrue(root.<Boolean>get("featured")));
            if (cf != null) {
                cf.stream().filter(PropertySearch::notBlank).limit(MAX_FIELD_FILTERS).forEach(f -> {
                    var m = FIELD_FILTER.matcher(f.trim());
                    if (!m.matches()) return; // ignore malformed filters rather than failing the search
                    // listing must hold this value for this extra field
                    Subquery<Long> sq = query.subquery(Long.class);
                    Root<Property> r2 = sq.from(Property.class);
                    MapJoin<Property, String, String> values = r2.joinMap("customValues");
                    sq.select(r2.get("id")).where(
                            cb.equal(r2.get("id"), root.get("id")),
                            cb.equal(values.key(), m.group(1)),
                            cb.equal(cb.lower(values.value()), m.group(2).trim().toLowerCase()));
                    p.add(cb.exists(sq));
                });
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    public Sort toSort(boolean admin) {
        String s = sort == null ? (admin ? "updated" : "latest") : sort;
        return switch (s) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"));
            case "featured" -> Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("publishedAt").nullsLast(), Sort.Order.desc("id"));
            case "area_desc" -> Sort.by(Sort.Order.desc("area"), Sort.Order.desc("id"));
            case "popular" -> Sort.by(Sort.Order.desc("viewCount"), Sort.Order.desc("id"));
            case "updated" -> Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("publishedAt").nullsLast(), Sort.Order.desc("id"));
        };
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
