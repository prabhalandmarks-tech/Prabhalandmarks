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
import jakarta.validation.constraints.NotNull;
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

    private final PropertyService service;
    private final TaxonomyService taxonomy;

    public AdminPropertyController(PropertyService service, TaxonomyService taxonomy) {
        this.service = service;
        this.taxonomy = taxonomy;
    }

    @GetMapping("/properties")
    public PageResponse<PropertyCard> list(@ModelAttribute PropertySearch search,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        return service.search(search, page, size, false);
    }

    @GetMapping("/properties/{id}")
    public PropertyDetail get(@PathVariable Long id) {
        return service.adminGet(id);
    }

    @PostMapping("/properties")
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyDetail create(@Valid @RequestBody PropertyRequest req, @AuthenticationPrincipal Jwt jwt) {
        return service.create(req, JwtService.userId(jwt));
    }

    @PutMapping("/properties/{id}")
    public PropertyDetail update(@PathVariable Long id, @Valid @RequestBody PropertyRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/properties/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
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
