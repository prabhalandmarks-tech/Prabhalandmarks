/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.admin;

import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.Enums.ReviewStatus;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.TaxonomyService;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import jakarta.persistence.EntityManager;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

/** Numbers for the admin analytics dashboard. Everything is computed live from the database. */
@RestController
@RequestMapping("/api/admin/analytics")
public class AnalyticsController {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final int DAYS = 30;

    public record DayPoint(LocalDate date, long sales, long rentals, long general, long signups) {}

    public record Slice(String key, String label, long value) {}

    public record DivisionStatus(Division division, long published, long drafts, long unpublished) {}

    public record TopProperty(Long id, String code, String title, Division division, String locality,
                              String coverImage, long views, long enquiries) {}

    public record StaffStat(Long id, String name, boolean active, long listings, long published, long pending, long rejected) {}

    public record Analytics(Instant generatedAt,
                            List<DayPoint> days,
                            long enquiries30, long enquiriesPrev30, long signups30, long signupsPrev30,
                            long totalViews, long publishedListings, long pendingApprovals,
                            List<Slice> enquiryPipeline,
                            List<DivisionStatus> listingsByDivision,
                            List<Slice> propertyTypes,
                            List<Slice> hotLocalities,
                            List<TopProperty> topViewed,
                            List<StaffStat> staff) {}

    private final EntityManager em;
    private final TaxonomyService taxonomy;
    private final UserRepository users;

    public AnalyticsController(EntityManager em, TaxonomyService taxonomy, UserRepository users) {
        this.em = em;
        this.taxonomy = taxonomy;
        this.users = users;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Analytics analytics() {
        LocalDate today = LocalDate.now(IST);
        LocalDate first = today.minusDays(DAYS - 1);
        LocalDate prevFirst = first.minusDays(DAYS);
        Instant since = prevFirst.atStartOfDay(IST).toInstant();

        // enquiries per day, split by division ("general" = contact form without a property)
        Map<LocalDate, long[]> perDay = new TreeMap<>();
        for (int i = 0; i < DAYS; i++) perDay.put(first.plusDays(i), new long[4]);
        long enq30 = 0, enqPrev = 0, sign30 = 0, signPrev = 0;
        List<Object[]> enquiries = em.createQuery(
                "select e.createdAt, p.division from Enquiry e left join e.property p where e.createdAt >= :t", Object[].class)
                .setParameter("t", since).getResultList();
        for (Object[] r : enquiries) {
            LocalDate d = ((Instant) r[0]).atZone(IST).toLocalDate();
            if (d.isBefore(first)) { enqPrev++; continue; }
            enq30++;
            long[] c = perDay.get(d);
            if (c == null) continue;
            if (r[1] == Division.SALES) c[0]++;
            else if (r[1] == Division.RENTALS) c[1]++;
            else c[2]++;
        }
        List<Instant> signups = em.createQuery(
                "select u.createdAt from User u where u.role = :r and u.createdAt >= :t", Instant.class)
                .setParameter("r", Role.USER).setParameter("t", since).getResultList();
        for (Instant i : signups) {
            LocalDate d = i.atZone(IST).toLocalDate();
            if (d.isBefore(first)) { signPrev++; continue; }
            sign30++;
            long[] c = perDay.get(d);
            if (c != null) c[3]++;
        }
        List<DayPoint> days = perDay.entrySet().stream()
                .map(e -> new DayPoint(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2], e.getValue()[3])).toList();

        // enquiry pipeline, in stage order
        Map<String, Long> status = new HashMap<>();
        em.createQuery("select e.status, count(e) from Enquiry e group by e.status", Object[].class).getResultList()
                .forEach(r -> status.put(String.valueOf(r[0]), (Long) r[1]));
        List<Slice> pipeline = List.of(
                new Slice("NEW", "New", status.getOrDefault("NEW", 0L)),
                new Slice("CONTACTED", "Contacted", status.getOrDefault("CONTACTED", 0L)),
                new Slice("SITE_VISIT", "Site visit", status.getOrDefault("SITE_VISIT", 0L)),
                new Slice("CLOSED", "Closed", status.getOrDefault("CLOSED", 0L)));

        // listings by division and status
        Map<Division, long[]> div = new EnumMap<>(Division.class);
        for (Division d : Division.values()) div.put(d, new long[3]);
        long published = 0;
        for (Object[] r : em.createQuery("select p.division, p.status, count(p) from Property p group by p.division, p.status", Object[].class).getResultList()) {
            long[] c = div.get((Division) r[0]);
            long n = (Long) r[2];
            switch ((ListingStatus) r[1]) {
                case PUBLISHED -> { c[0] += n; published += n; }
                case DRAFT -> c[1] += n;
                case UNPUBLISHED -> c[2] += n;
            }
        }
        List<DivisionStatus> byDivision = div.entrySet().stream()
                .map(e -> new DivisionStatus(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2])).toList();

        // property types (all divisions), largest first
        Map<String, Long> types = new LinkedHashMap<>();
        for (Object[] r : em.createQuery("""
                select p.division, p.category, p.propertyType, count(p) from Property p
                group by p.division, p.category, p.propertyType""", Object[].class).getResultList()) {
            String label = taxonomy.label((Division) r[0], (com.prabha.landmarks.property.Enums.Category) r[1], (String) r[2]);
            types.merge(label == null ? (String) r[2] : label, (Long) r[3], Long::sum);
        }
        List<Slice> typeSlices = types.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(8).map(e -> new Slice(e.getKey(), e.getKey(), e.getValue())).toList();

        // localities with the most enquiries
        List<Slice> hot = em.createQuery("""
                select coalesce(p.locality, 'Other'), count(e) from Enquiry e join e.property p
                group by p.locality order by count(e) desc""", Object[].class)
                .setMaxResults(6).getResultList().stream()
                .map(r -> new Slice((String) r[0], (String) r[0], (Long) r[1])).toList();

        // most viewed listings, with their enquiry counts
        List<Property> top = em.createQuery("select p from Property p where p.status = :s order by p.viewCount desc", Property.class)
                .setParameter("s", ListingStatus.PUBLISHED).setMaxResults(6).getResultList();
        Map<Long, Long> enqByProp = new HashMap<>();
        if (!top.isEmpty()) {
            em.createQuery("select e.property.id, count(e) from Enquiry e where e.property.id in :ids group by e.property.id", Object[].class)
                    .setParameter("ids", top.stream().map(Property::getId).toList()).getResultList()
                    .forEach(r -> enqByProp.put((Long) r[0], (Long) r[1]));
        }
        List<TopProperty> topViewed = top.stream().map(p -> new TopProperty(p.getId(), p.getCode(), p.getTitle(), p.getDivision(),
                p.getLocality(), p.coverUrl(), p.getViewCount(), enqByProp.getOrDefault(p.getId(), 0L))).toList();

        long views = em.createQuery("select coalesce(sum(p.viewCount), 0) from Property p", Long.class).getSingleResult();
        long pending = em.createQuery("select count(p) from Property p where p.reviewStatus = :r", Long.class)
                .setParameter("r", ReviewStatus.PENDING).getSingleResult();

        // staff performance
        List<User> staffUsers = users.findByRole(Role.STAFF, Sort.by("fullName"));
        Map<Long, long[]> perStaff = new HashMap<>();
        if (!staffUsers.isEmpty()) {
            for (Object[] r : em.createQuery("""
                    select p.createdBy, p.status, p.reviewStatus, count(p) from Property p
                    where p.createdBy in :ids group by p.createdBy, p.status, p.reviewStatus""", Object[].class)
                    .setParameter("ids", staffUsers.stream().map(User::getId).toList()).getResultList()) {
                long[] c = perStaff.computeIfAbsent((Long) r[0], k -> new long[4]);
                long n = (Long) r[3];
                c[0] += n;
                if (r[1] == ListingStatus.PUBLISHED) c[1] += n;
                if (r[2] == ReviewStatus.PENDING) c[2] += n;
                if (r[2] == ReviewStatus.REJECTED) c[3] += n;
            }
        }
        List<StaffStat> staff = staffUsers.stream().map(u -> {
            long[] c = perStaff.getOrDefault(u.getId(), new long[4]);
            return new StaffStat(u.getId(), u.getFullName(), u.isActive(), c[0], c[1], c[2], c[3]);
        }).toList();

        return new Analytics(Instant.now(), days, enq30, enqPrev, sign30, signPrev, views, published, pending,
                pipeline, byDivision, typeSlices, hot, topViewed, staff);
    }
}
