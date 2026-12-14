/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.admin;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.audit.AuditService.AuditDto;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.enquiry.Enquiry;
import com.prabha.landmarks.enquiry.EnquiryDtos.AdminEnquiryDto;
import com.prabha.landmarks.enquiry.EnquiryDtos.UpdateEnquiry;
import com.prabha.landmarks.enquiry.EnquiryRepository;
import com.prabha.landmarks.enquiry.EnquiryService;
import com.prabha.landmarks.notification.NotificationService;
import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.property.PropertyRepository;
import com.prabha.landmarks.property.PropertySearch;
import com.prabha.landmarks.property.PropertyService;
import com.prabha.landmarks.settings.SettingsService;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserDto;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    public record DayCount(LocalDate date, long count) {}

    public record Dashboard(long salesTotal, long rentalsTotal, long residential, long commercial,
                            long published, long drafts, long unpublished, long featured,
                            long enquiriesTotal, long enquiriesNew, long enquiriesThisWeek, long customers,
                            List<DayCount> enquiryTrend, List<PropertyCard> recentProperties,
                            List<AdminEnquiryDto> recentEnquiries, List<AuditDto> recentActivity,
                            boolean emailConfigured, long pendingApprovals) {}

    public record AdminUserDto(UserDto user, long enquiries) {}

    public record ActiveChange(boolean active) {}

    private final PropertyRepository properties;
    private final PropertyService propertyService;
    private final EnquiryRepository enquiryRepo;
    private final EnquiryService enquiryService;
    private final UserRepository users;
    private final AuditService audit;
    private final SettingsService settings;
    private final NotificationService notifications;

    public AdminController(PropertyRepository properties, PropertyService propertyService, EnquiryRepository enquiryRepo,
                           EnquiryService enquiryService, UserRepository users, AuditService audit,
                           SettingsService settings, NotificationService notifications) {
        this.properties = properties;
        this.propertyService = propertyService;
        this.enquiryRepo = enquiryRepo;
        this.enquiryService = enquiryService;
        this.users = users;
        this.audit = audit;
        this.settings = settings;
        this.notifications = notifications;
    }

    @GetMapping("/dashboard")
    @Transactional(readOnly = true)
    public Dashboard dashboard() {
        Instant since = LocalDate.now(IST).minusDays(13).atStartOfDay(IST).toInstant();
        Map<LocalDate, Long> perDay = enquiryRepo.createdSince(since).stream()
                .collect(Collectors.groupingBy(i -> i.atZone(IST).toLocalDate(), Collectors.counting()));
        List<DayCount> trend = new ArrayList<>();
        for (int i = 13; i >= 0; i--) {
            LocalDate d = LocalDate.now(IST).minusDays(i);
            trend.add(new DayCount(d, perDay.getOrDefault(d, 0L)));
        }
        PropertySearch recent = new PropertySearch(null, null, null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, "updated", null);
        return new Dashboard(
                properties.countByDivision(Division.SALES),
                properties.countByDivision(Division.RENTALS),
                properties.countByCategory(Category.RESIDENTIAL),
                properties.countByCategory(Category.COMMERCIAL),
                properties.countByStatus(ListingStatus.PUBLISHED),
                properties.countByStatus(ListingStatus.DRAFT),
                properties.countByStatus(ListingStatus.UNPUBLISHED),
                properties.countByFeaturedTrue(),
                enquiryRepo.count(),
                enquiryRepo.countByStatus(Enquiry.Status.NEW),
                enquiryRepo.countByCreatedAtAfter(Instant.now().minus(7, ChronoUnit.DAYS)),
                users.countByRole(Role.USER),
                trend,
                propertyService.search(recent, 0, 6, false).content(),
                enquiryService.recent(6),
                audit.recent(8),
                notifications.isConfigured(),
                properties.countByReviewStatus(com.prabha.landmarks.property.Enums.ReviewStatus.PENDING));
    }

    // -------------------------------------------------------------- enquiries

    @GetMapping("/enquiries")
    public PageResponse<AdminEnquiryDto> enquiries(@RequestParam(required = false) Enquiry.Status status,
                                                   @RequestParam(required = false) Enquiry.Type type,
                                                   @RequestParam(defaultValue = "") String q,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "20") int size) {
        return enquiryService.search(status, type, q, page, size);
    }

    @PatchMapping("/enquiries/{id}")
    public AdminEnquiryDto updateEnquiry(@PathVariable Long id, @Valid @RequestBody UpdateEnquiry req) {
        return enquiryService.update(id, req);
    }

    @PostMapping("/enquiries/{id}/resend")
    public AdminEnquiryDto resend(@PathVariable Long id) {
        return enquiryService.resendNotification(id);
    }

    // ------------------------------------------------------------------ users

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public PageResponse<AdminUserDto> users(@RequestParam(defaultValue = "") String q,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        var result = users.search(Role.USER, q.trim(), PageRequest.of(Math.max(page, 0), Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "createdAt")));
        List<Long> ids = result.getContent().stream().map(User::getId).toList();
        Map<Long, Long> counts = ids.isEmpty() ? Map.of() : enquiryRepo.countByUsers(ids).stream()
                .collect(Collectors.toMap(EnquiryRepository.UserCount::getUserId, EnquiryRepository.UserCount::getTotal));
        return PageResponse.of(result, u -> new AdminUserDto(UserDto.of(u), counts.getOrDefault(u.getId(), 0L)));
    }

    @PatchMapping("/users/{id}/active")
    @Transactional
    public UserDto setActive(@PathVariable Long id, @RequestBody ActiveChange body) {
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        if (u.isAdmin()) throw ApiException.badRequest("NOT_ALLOWED", "Admin accounts cannot be changed here");
        u.setActive(body.active());
        audit.log(body.active() ? "USER_ACTIVATED" : "USER_DEACTIVATED", "USER", id, u.getFullName());
        return UserDto.of(u);
    }

    /** Super Admin only: permanently removes a customer, their enquiries and saved properties. */
    @DeleteMapping("/users/{id}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteUser(@PathVariable Long id) {
        User u = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        if (u.getRole() != Role.USER) throw ApiException.badRequest("NOT_ALLOWED", "Only customer accounts can be deleted here");
        long removed = enquiryRepo.deleteByUserId(id);
        users.delete(u);
        audit.log("USER_DELETED", "USER", id, u.getFullName() + " (" + u.getMobile() + "), " + removed + " enquiries removed");
    }

    // --------------------------------------------------------------- settings

    @GetMapping("/settings")
    public Map<String, Object> getSettings() {
        Map<String, Object> out = new LinkedHashMap<>(settings.getAll(SettingsService.EDITABLE));
        out.put("_emailConfigured", notifications.isConfigured());
        return out;
    }

    @PutMapping("/settings")
    public Map<String, String> updateSettings(@RequestBody Map<String, String> body) {
        Map<String, String> result = settings.update(body);
        audit.log("SETTINGS_UPDATED", "SETTINGS", null, String.join(", ", body.keySet()));
        return result;
    }

    @GetMapping("/audit-logs")
    public PageResponse<AuditDto> auditLogs(@RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "30") int size) {
        return audit.page(Math.max(page, 0), Math.min(size, 100));
    }
}
