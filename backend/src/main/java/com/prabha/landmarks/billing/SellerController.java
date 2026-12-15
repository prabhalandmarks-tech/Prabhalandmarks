/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import com.prabha.landmarks.auth.JwtService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.property.Enums.Availability;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.property.PropertyDtos.PropertyDetail;
import com.prabha.landmarks.property.PropertyDtos.PropertyRequest;
import com.prabha.landmarks.property.PropertyDtos.TypeDto;
import com.prabha.landmarks.property.PropertySearch;
import com.prabha.landmarks.property.PropertyService;
import com.prabha.landmarks.property.TaxonomyService;
import com.prabha.landmarks.storage.UploadController;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.EnumSet;
import java.util.List;

/**
 * Property owners with a plan list their own properties. Same form and rules as staff:
 * every new listing or change waits for an admin's approval before it shows on the website.
 */
@RestController
@RequestMapping("/api/me/seller")
public class SellerController {

    public record AvailabilityChange(@NotNull Availability availability) {}

    private final PropertyService service;
    private final TaxonomyService taxonomy;
    private final BillingService billing;
    private final UploadController uploads;

    public SellerController(PropertyService service, TaxonomyService taxonomy, BillingService billing, UploadController uploads) {
        this.service = service;
        this.taxonomy = taxonomy;
        this.billing = billing;
        this.uploads = uploads;
    }

    @GetMapping("/property-types")
    public List<TypeDto> types() {
        return taxonomy.all();
    }

    @GetMapping("/properties")
    public PageResponse<PropertyCard> list(@ModelAttribute PropertySearch search,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "24") int size,
                                           @AuthenticationPrincipal Jwt jwt) {
        return service.searchOwnedBy(search, JwtService.userId(jwt), page, size);
    }

    @GetMapping("/properties/{id}")
    public PropertyDetail get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.consoleGet(id, JwtService.userId(jwt), true);
    }

    @PostMapping("/properties")
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyDetail create(@Valid @RequestBody PropertyRequest req, @AuthenticationPrincipal Jwt jwt) {
        Long uid = JwtService.userId(jwt);
        billing.requirePlan(uid, true);
        return service.create(req, uid, true);
    }

    @PutMapping("/properties/{id}")
    public PropertyDetail update(@PathVariable Long id, @Valid @RequestBody PropertyRequest req, @AuthenticationPrincipal Jwt jwt) {
        Long uid = JwtService.userId(jwt);
        billing.requirePlan(uid, false);
        return service.update(id, req, uid, true);
    }

    /** Owners may remove their own listing at any time; it is deleted with its photos. */
    @DeleteMapping("/properties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        own(id, jwt);
        service.delete(id);
    }

    @PatchMapping("/properties/{id}/availability")
    public PropertyDetail availability(@PathVariable Long id, @Valid @RequestBody AvailabilityChange body, @AuthenticationPrincipal Jwt jwt) {
        own(id, jwt);
        if (!EnumSet.of(Availability.AVAILABLE, Availability.UNDER_OFFER, Availability.SOLD, Availability.RENTED).contains(body.availability())) {
            throw ApiException.badRequest("NOT_ALLOWED", "Choose available, under offer, sold or rented out");
        }
        return service.setAvailability(id, body.availability());
    }

    @PostMapping(value = "/uploads", consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public List<UploadController.UploadResult> upload(@RequestParam("files") List<MultipartFile> files,
                                                      @AuthenticationPrincipal Jwt jwt) throws IOException {
        // owners may add photos before choosing a plan; unused uploads are cleaned up after 48 hours
        return uploads.upload(files);
    }

    private void own(Long id, Jwt jwt) {
        Property p = service.load(id);
        if (!JwtService.userId(jwt).equals(p.getCreatedBy())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "NOT_YOUR_LISTING", "You can only change your own listings");
        }
    }
}
