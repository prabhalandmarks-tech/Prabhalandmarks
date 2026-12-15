/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.auth.JwtService;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.property.Enums.Availability;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.property.PropertyDtos.PropertyDetail;
import com.prabha.landmarks.property.PropertyDtos.PropertyRequest;
import com.prabha.landmarks.property.PropertyDtos.TypeDto;
import jakarta.validation.Valid;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminPropertyController {

    public record StatusChange(@NotNull ListingStatus status) {}

    public record FeaturedChange(boolean featured) {}

    public record AvailabilityChange(@NotNull Availability availability) {}

    public record ApproveRequest(boolean publish) {}

    public record RejectRequest(@Size(max = 500) String note) {}

    /** A listing waiting for approval, with who sent it. */
    public record ReviewItem(PropertyCard property, String submittedBy, Instant submittedAt, boolean liveEdit) {}

    private final PropertyService service;
    private final TaxonomyService taxonomy;
    private final UserRepository users;

    public AdminPropertyController(PropertyService service, TaxonomyService taxonomy, UserRepository users) {
        this.service = service;
        this.taxonomy = taxonomy;
        this.users = users;
    }

    /** True for staff. A deactivated staff member is locked out at once, even with an unexpired token. */
    private boolean staff(Jwt jwt) {
        if (!"STAFF".equals(jwt.getClaimAsString("role"))) return false;
        boolean active = users.findById(JwtService.userId(jwt)).map(User::isActive).orElse(false);
        if (!active) throw new ApiException(HttpStatus.UNAUTHORIZED, "ACCOUNT_DISABLED", "Your account is not active");
        return true;
    }

    @GetMapping("/properties")
    public PageResponse<PropertyCard> list(@ModelAttribute PropertySearch search,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size,
                                           @AuthenticationPrincipal Jwt jwt) {
        if (staff(jwt)) return service.searchOwnedBy(search, JwtService.userId(jwt), page, size);
        return service.search(search, page, size, false);
    }

    @GetMapping("/properties/{id}")
    public PropertyDetail get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.consoleGet(id, JwtService.userId(jwt), staff(jwt));
    }

    @PostMapping("/properties")
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyDetail create(@Valid @RequestBody PropertyRequest req, @AuthenticationPrincipal Jwt jwt) {
        return service.create(req, JwtService.userId(jwt), staff(jwt));
    }

    @PutMapping("/properties/{id}")
    public PropertyDetail update(@PathVariable Long id, @Valid @RequestBody PropertyRequest req,
                                 @AuthenticationPrincipal Jwt jwt) {
        return service.update(id, req, JwtService.userId(jwt), staff(jwt));
    }

    @DeleteMapping("/properties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        service.delete(id, JwtService.userId(jwt), staff(jwt));
    }

    // ------------------------------------------------------------ approvals

    @GetMapping("/approvals")
    @Transactional(readOnly = true)
    public List<ReviewItem> approvals() {
        List<Property> pending = service.pendingReview();
        Map<Long, String> names = new HashMap<>();
        users.findAllById(pending.stream().map(Property::getCreatedBy).filter(java.util.Objects::nonNull).distinct().toList())
                .forEach(u -> names.put(u.getId(), u.getRole() == com.prabha.landmarks.user.Role.USER ? u.getFullName() + " (owner)" : u.getFullName()));
        return pending.stream().map(p -> new ReviewItem(service.toCard(p),
                names.getOrDefault(p.getCreatedBy(), "Staff"), p.getSubmittedAt(), p.getPendingChanges() != null)).toList();
    }

    @PostMapping("/properties/{id}/approve")
    public PropertyDetail approve(@PathVariable Long id, @RequestBody ApproveRequest body) {
        return service.approve(id, body.publish());
    }

    @PostMapping("/properties/{id}/reject")
    public PropertyDetail reject(@PathVariable Long id, @Valid @RequestBody RejectRequest body) {
        return service.reject(id, body.note());
    }

    @PatchMapping("/properties/{id}/status")
    public PropertyDetail status(@PathVariable Long id, @Valid @RequestBody StatusChange body) {
        return service.setStatus(id, body.status());
    }

    @PatchMapping("/properties/{id}/featured")
    public PropertyDetail featured(@PathVariable Long id, @RequestBody FeaturedChange body) {
        return service.setFeatured(id, body.featured());
    }

    @PatchMapping("/properties/{id}/availability")
    public PropertyDetail availability(@PathVariable Long id, @Valid @RequestBody AvailabilityChange body) {
        return service.setAvailability(id, body.availability());
    }

    // ------------------------------------------------------------ taxonomy

    @GetMapping("/property-types")
    public List<TypeDto> types() {
        return taxonomy.all();
    }

    @PostMapping("/property-types")
    @ResponseStatus(HttpStatus.CREATED)
    public TypeDto createType(@Valid @RequestBody TaxonomyService.TypeRequest req) {
        return taxonomy.create(req);
    }

    @PutMapping("/property-types/{id}")
    public TypeDto updateType(@PathVariable Long id, @Valid @RequestBody TaxonomyService.TypeRequest req) {
        return taxonomy.update(id, req);
    }
}
