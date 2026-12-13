/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.common.RequestUtils;
import com.prabha.landmarks.enquiry.EnquiryDtos.*;
import com.prabha.landmarks.notification.EnquiryCreatedEvent;
import com.prabha.landmarks.notification.NotificationService;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.property.PropertyRepository;
import com.prabha.landmarks.property.PropertyService;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EnquiryService {

    private final EnquiryRepository enquiries;
    private final SavedPropertyRepository saved;
    private final PropertyRepository properties;
    private final PropertyService propertyService;
    private final UserRepository users;
    private final ApplicationEventPublisher events;
    private final NotificationService notifications;
    private final AuditService audit;

    public EnquiryService(EnquiryRepository enquiries, SavedPropertyRepository saved, PropertyRepository properties,
                          PropertyService propertyService, UserRepository users, ApplicationEventPublisher events,
                          NotificationService notifications, AuditService audit) {
        this.enquiries = enquiries;
        this.saved = saved;
        this.properties = properties;
        this.propertyService = propertyService;
        this.users = users;
        this.events = events;
        this.notifications = notifications;
        this.audit = audit;
    }

    // ---------------------------------------------------------------- customer

    @Transactional
    public EnquiryResult createForUser(Long userId, CreateEnquiry req) {
        User user = activeUser(userId);
        Property p = properties.findById(req.propertyId())
                .filter(x -> x.getStatus() == ListingStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Property"));

        var existing = enquiries.findByUserIdAndPropertyIdAndType(userId, p.getId(), Enquiry.Type.PROPERTY);
        if (existing.isPresent()) {
            return new EnquiryResult(existing.get().getId(), true,
                    "You have already shown interest in this property. Our team will be in touch.");
        }
        Enquiry e = new Enquiry();
        e.setType(Enquiry.Type.PROPERTY);
        e.setProperty(p);
        e.setUser(user);
        e.setName(user.getFullName());
        e.setMobile(user.getMobile());
        e.setEmail(user.getEmail());
        e.setMessage(blankToNull(req.message()));
        e = enquiries.save(e);
        events.publishEvent(new EnquiryCreatedEvent(e.getId()));
        return new EnquiryResult(e.getId(), false, "Thank you! A Prabha property advisor will contact you shortly.");
    }

    @Transactional
    public EnquiryResult createGeneral(ContactRequest req) {
        String mobile = RequestUtils.normalizeMobile(req.mobile());
        if (!RequestUtils.isValidIndianMobile(mobile)) {
            throw ApiException.badRequest("INVALID_MOBILE", "Enter a valid 10-digit mobile number");
        }
        Enquiry e = new Enquiry();
        e.setType(Enquiry.Type.GENERAL);
        if (req.propertyCode() != null && !req.propertyCode().isBlank()) {
            properties.findByCodeAndStatus(req.propertyCode().trim(), ListingStatus.PUBLISHED).ifPresent(e::setProperty);
        }
        e.setName(req.name().trim());
        e.setMobile(mobile);
        e.setEmail(req.email().trim().toLowerCase());
        e.setMessage(req.message().trim());
        e = enquiries.save(e);
        events.publishEvent(new EnquiryCreatedEvent(e.getId()));
        return new EnquiryResult(e.getId(), false, "Thank you for reaching out. We will get back to you shortly.");
    }

    @Transactional(readOnly = true)
    public List<MyEnquiryDto> mine(Long userId) {
        return enquiries.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(e -> new MyEnquiryDto(e.getId(), e.getMessage(), e.getStatus(), e.getCreatedAt(),
                        e.getProperty() == null ? null : propertyService.toCard(e.getProperty())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PropertyCard> savedCards(Long userId) {
        return saved.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(SavedProperty::getProperty)
                .filter(p -> p.getStatus() == ListingStatus.PUBLISHED)
                .map(propertyService::toCard).toList();
    }

    @Transactional(readOnly = true)
    public List<Long> savedIds(Long userId) {
        return saved.propertyIds(userId);
    }

    @Transactional
    public void save(Long userId, Long propertyId) {
        if (saved.existsByUserIdAndPropertyId(userId, propertyId)) return;
        Property p = properties.findById(propertyId)
                .filter(x -> x.getStatus() == ListingStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Property"));
        SavedProperty s = new SavedProperty();
        s.setUser(activeUser(userId));
        s.setProperty(p);
        saved.save(s);
    }

    @Transactional
    public void unsave(Long userId, Long propertyId) {
        saved.remove(userId, propertyId);
    }

    // ------------------------------------------------------------------- admin

    @Transactional(readOnly = true)
    public PageResponse<AdminEnquiryDto> search(Enquiry.Status status, Enquiry.Type type, String q, int page, int size) {
        var pr = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.of(enquiries.search(status, type, q == null ? "" : q.trim(), pr), this::toAdmin);
    }

    @Transactional
    public AdminEnquiryDto update(Long id, UpdateEnquiry req) {
        Enquiry e = enquiries.findById(id).orElseThrow(() -> ApiException.notFound("Enquiry"));
        if (req.status() != null) e.setStatus(req.status());
        if (req.adminNote() != null) e.setAdminNote(blankToNull(req.adminNote()));
        audit.log("ENQUIRY_UPDATED", "ENQUIRY", id, "status=" + e.getStatus());
        return toAdmin(e);
    }

    public AdminEnquiryDto resendNotification(Long id) {
        if (!notifications.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "SMTP_NOT_CONFIGURED",
                    "Email is not configured on the server. Set SMTP_HOST, SMTP_USERNAME and SMTP_PASSWORD.");
        }
        notifications.sendForEnquiry(id);
        audit.log("ENQUIRY_NOTIFICATION_RESENT", "ENQUIRY", id, null);
        return get(id);
    }

    @Transactional(readOnly = true)
    public AdminEnquiryDto get(Long id) {
        return toAdmin(enquiries.findById(id).orElseThrow(() -> ApiException.notFound("Enquiry")));
    }

    @Transactional(readOnly = true)
    public List<AdminEnquiryDto> recent(int n) {
        return enquiries.findAll(PageRequest.of(0, n, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(this::toAdmin).getContent();
    }

    public AdminEnquiryDto toAdmin(Enquiry e) {
        Property p = e.getProperty();
        PropertyRef ref = p == null ? null : new PropertyRef(p.getId(), p.getCode(), p.getTitle(), p.getDivision(),
                p.getCategory(), p.getPropertyType(), p.getLocality(), p.getCity(), p.coverUrl());
        return new AdminEnquiryDto(e.getId(), e.getType(), e.getName(), e.getMobile(), e.getEmail(), e.getMessage(),
                e.getStatus(), e.getAdminNote(), e.getNotificationStatus(), e.getNotificationError(),
                e.getUser() == null ? null : e.getUser().getId(), ref, e.getCreatedAt(), e.getUpdatedAt());
    }

    private User activeUser(Long userId) {
        User u = users.findById(userId).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in again"));
        if (!u.isActive()) throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled");
        return u;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
