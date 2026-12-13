package com.prabha.landmarks.property;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.property.Enums.*;
import com.prabha.landmarks.property.PropertyDtos.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;

@Service
public class PropertyService {

    /** Every published listing needs 6-10 HD photos. */
    public static final int MIN_IMAGES_TO_PUBLISH = 6;
    public static final int MAX_IMAGES = 10;

    private final PropertyRepository repo;
    private final TaxonomyService taxonomy;
    private final AuditService audit;

    private final org.springframework.context.ApplicationEventPublisher events;
    private final com.prabha.landmarks.common.PublicCache cache;
    private final ViewCounter views;

    public PropertyService(PropertyRepository repo, TaxonomyService taxonomy, AuditService audit,
                           org.springframework.context.ApplicationEventPublisher events,
                           com.prabha.landmarks.common.PublicCache cache, ViewCounter views) {
        this.events = events;
        this.cache = cache;
        this.views = views;
        this.repo = repo;
        this.taxonomy = taxonomy;
        this.audit = audit;
    }

    // ------------------------------------------------------------------ reads

    @Transactional(readOnly = true)
    public PageResponse<PropertyCard> search(PropertySearch s, int page, int size, boolean publicOnly) {
        int pg = Math.max(page, 0);
        int sz = Math.min(Math.max(size, 1), 48);
        if (!publicOnly) return runSearch(s, pg, sz, false); // admins always see live data
        return cache.get("search:" + s + ":" + pg + ":" + sz, () -> runSearch(s, pg, sz, true));
    }

    private PageResponse<PropertyCard> runSearch(PropertySearch s, int page, int size, boolean publicOnly) {
        PageRequest pr = PageRequest.of(page, size, s.toSort(!publicOnly));
        Page<Property> result = repo.findAll(s.toSpecification(publicOnly), pr);
        return PageResponse.of(result, this::toCard);
    }

    @Transactional(readOnly = true)
    public PropertyDetail getPublished(String code) {
        PropertyDetail d = cache.get("detail:" + code, () -> repo.findByCodeAndStatus(code, ListingStatus.PUBLISHED)
                .map(this::toDetail).orElse(null));
        if (d == null) throw ApiException.notFound("Property");
        views.record(d.id()); // saved in batches every 30 s
        return d;
    }

    @Transactional(readOnly = true)
    public List<PropertyCard> similar(String code, int limit) {
        return cache.get("similar:" + code + ":" + limit, () -> findSimilar(code, limit));
    }

    private List<PropertyCard> findSimilar(String code, int limit) {
        Property p = repo.findByCodeAndStatus(code, ListingStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Property"));
        PropertySearch sameType = new PropertySearch(p.getDivision(), p.getCategory(), List.of(p.getPropertyType()),
                null, null, null, null, null, null, null, null, null, null, null, null, null, null, "featured", null);
        List<PropertyCard> out = new ArrayList<>(search(sameType, 0, limit + 1, true).content());
        if (out.size() <= limit) {
            PropertySearch sameCategory = new PropertySearch(p.getDivision(), p.getCategory(), null,
                    null, null, null, null, null, null, null, null, null, null, null, null, null, null, "featured", null);
            for (PropertyCard c : search(sameCategory, 0, limit * 2, true).content()) {
                if (out.stream().noneMatch(o -> o.id().equals(c.id()))) out.add(c);
            }
        }
        return out.stream().filter(c -> !c.id().equals(p.getId())).limit(limit).toList();
    }

    @Transactional(readOnly = true)
    public PropertyDetail adminGet(Long id) {
        return toDetail(load(id));
    }

    @Transactional(readOnly = true)
    public Property load(Long id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Property"));
    }

    // ----------------------------------------------------------------- writes

    @Transactional
    public PropertyDetail create(PropertyRequest req, Long adminId) {
        cache.invalidate();
        Property p = new Property();
        p.setCreatedBy(adminId);
        String prefix = req.division() == Division.SALES ? "PLS" : "PLR";
        p.setCode(prefix + repo.nextCodeSequence());
        apply(p, req);
        ListingStatus target = req.status() == null ? ListingStatus.DRAFT : req.status();
        transition(p, target);
        p = repo.save(p);
        audit.log("PROPERTY_CREATED", "PROPERTY", p.getCode(), p.getTitle() + " [" + p.getStatus() + "]");
        return toDetail(p);
    }

    @Transactional
    public PropertyDetail update(Long id, PropertyRequest req) {
        cache.invalidate();
        Property p = load(id);
        if (p.getDivision() != req.division()) {
            throw ApiException.badRequest("DIVISION_LOCKED",
                    "A listing cannot move between Sales and Rentals. Create a new listing instead.");
        }
        apply(p, req);
        transition(p, req.status() == null ? p.getStatus() : req.status());
        audit.log("PROPERTY_UPDATED", "PROPERTY", p.getCode(), p.getTitle() + " [" + p.getStatus() + "]");
        return toDetail(p);
    }

    @Transactional
    public void delete(Long id) {
        cache.invalidate();
        Property p = load(id);
        List<String> photos = p.getImages().stream().map(PropertyImage::getUrl).toList();
        repo.delete(p);
        events.publishEvent(new com.prabha.landmarks.storage.PhotoCleanup.PhotosReleased(photos));
        audit.log("PROPERTY_DELETED", "PROPERTY", p.getCode(), p.getTitle());
    }

    @Transactional
    public PropertyDetail setStatus(Long id, ListingStatus status) {
        cache.invalidate();
        Property p = load(id);
        transition(p, status);
        audit.log("PROPERTY_" + status.name(), "PROPERTY", p.getCode(), p.getTitle());
        return toDetail(p);
    }

    @Transactional
    public PropertyDetail setFeatured(Long id, boolean featured) {
        cache.invalidate();
        Property p = load(id);
        p.setFeatured(featured);
        audit.log(featured ? "PROPERTY_FEATURED" : "PROPERTY_UNFEATURED", "PROPERTY", p.getCode(), p.getTitle());
        return toDetail(p);
    }

    @Transactional
    public PropertyDetail setAvailability(Long id, Availability availability) {
        cache.invalidate();
        Property p = load(id);
        if (p.getDivision() == Division.SALES && availability == Availability.RENTED
                || p.getDivision() == Division.RENTALS && availability == Availability.SOLD) {
            throw ApiException.badRequest("INVALID_AVAILABILITY", "This availability does not apply to the division");
        }
        p.setAvailability(availability);
        audit.log("PROPERTY_AVAILABILITY", "PROPERTY", p.getCode(), availability.name());
        return toDetail(p);
    }

    private void transition(Property p, ListingStatus target) {
        if (target == ListingStatus.PUBLISHED) {
            validateForPublish(p);
            if (p.getPublishedAt() == null) p.setPublishedAt(Instant.now());
        }
        p.setStatus(target);
    }

    /** Business rules a listing must satisfy before it is visible to the public. */
    private void validateForPublish(Property p) {
        List<String> problems = new ArrayList<>();
        TypeDto type = taxonomy.require(p.getDivision(), p.getCategory(), p.getPropertyType());
        if (!type.active()) problems.add("property type is inactive");
        if (p.getImages().size() < MIN_IMAGES_TO_PUBLISH) problems.add("at least " + MIN_IMAGES_TO_PUBLISH + " photos");
        if (p.getPrice() == null || p.getPrice().signum() <= 0)
            problems.add(p.getDivision() == Division.RENTALS ? "monthly rent" : "sale price");
        if (blank(p.getLocality())) problems.add("locality");
        if (blank(p.getCity())) problems.add("city");
        if (p.getArea() == null || p.getArea().signum() <= 0) problems.add("area");
        if (blank(p.getDescription()) || p.getDescription().trim().length() < 30) problems.add("a description (30+ characters)");
        if (type.hasRooms() && p.getBedrooms() == null) problems.add("bedrooms");
        for (var f : type.fields()) {
            if (f.required() && blank(p.getCustomValues().get(f.key()))) problems.add(f.label().toLowerCase());
        }
        if (!problems.isEmpty()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "NOT_READY_TO_PUBLISH",
                    "To publish, please add: " + String.join(", ", problems) + ". You can save it as a draft meanwhile.");
        }
    }

    private void apply(Property p, PropertyRequest r) {
        TypeDto type = taxonomy.require(r.division(), r.category(), r.propertyType());
        p.setTitle(r.title().trim());
        p.setDescription(trim(r.description()));
        p.setDivision(r.division());
        p.setCategory(r.category());
        p.setPropertyType(type.code());
        if (r.availability() != null) p.setAvailability(r.availability());
        if (r.featured() != null) p.setFeatured(r.featured());
        p.setLocality(trim(r.locality()));
        p.setAddress(trim(r.address()));
        p.setCity(trim(r.city()));
        p.setState(trim(r.state()));
        p.setPincode(trim(r.pincode()));
        p.setLatitude(r.latitude());
        p.setLongitude(r.longitude());
        p.setPrice(r.price());
        p.setPriceNegotiable(Boolean.TRUE.equals(r.priceNegotiable()));
        p.setArea(r.area());
        p.setAreaUnit(r.areaUnit() == null ? (type.isLand() ? AreaUnit.SQYD : AreaUnit.SQFT) : r.areaUnit());
        p.setPlotArea(r.plotArea());
        p.setBuiltUpArea(type.isLand() ? null : r.builtUpArea());
        p.setPlotDimensions(type.isLand() || "VILLA".equals(type.code()) || "INDEPENDENT_HOUSE".equals(type.code())
                ? trim(r.plotDimensions()) : null);
        p.setBedrooms(type.hasRooms() ? r.bedrooms() : null);
        p.setBathrooms(type.isLand() ? null : r.bathrooms());
        p.setBalconies(type.hasRooms() ? r.balconies() : null);
        p.setFloors(type.isLand() ? null : r.floors());
        p.setFloorNumber(type.isLand() ? null : r.floorNumber());
        p.setFacing(trim(r.facing()));
        p.setPossessionDate(r.possessionDate());
        p.setAgeYears(type.isLand() ? null : r.ageYears());
        p.setOfficeConfig(type.isOffice() ? trim(r.officeConfig()) : null);
        p.setParking(type.isLand() ? null : trim(r.parking()));
        p.setFurnishing(type.isLand() ? null : r.furnishing());
        p.setApprovalAuthority(trim(r.approvalAuthority()));
        p.setApprovalType(trim(r.approvalType()));
        p.setApprovalNumber(trim(r.approvalNumber()));
        p.setReraNumber(trim(r.reraNumber()));
        p.setDocumentationDetails(trim(r.documentationDetails()));

        if (r.division() == Division.RENTALS) {
            p.setSecurityDeposit(r.securityDeposit());
            p.setMaintenanceCharges(r.maintenanceCharges());
            p.setLeaseDurationMonths(r.leaseDurationMonths());
            p.setAvailableFrom(r.availableFrom());
            p.setTenantPreference(trim(r.tenantPreference()));
            p.setConstructionStatus(null);
        } else {
            p.setSecurityDeposit(null);
            p.setLeaseDurationMonths(null);
            p.setAvailableFrom(null);
            p.setTenantPreference(null);
            p.setMaintenanceCharges(r.maintenanceCharges());
            p.setConstructionStatus(type.isLand() ? null : r.constructionStatus());
        }

        p.getAmenities().clear();
        if (r.amenities() != null) r.amenities().stream().map(String::trim).filter(s -> !s.isEmpty())
                .forEach(p.getAmenities()::add);
        p.getHighlights().clear();
        if (r.highlights() != null) r.highlights().stream().map(String::trim).filter(s -> !s.isEmpty())
                .forEach(p.getHighlights()::add);

        if (r.customValues() != null) applyCustomValues(p, type, r.customValues());

        replaceImages(p, r.images() == null ? List.of() : r.images());
    }

    /** Keeps only values for the type's own fields, each checked against the kind of field. */
    private void applyCustomValues(Property p, TypeDto type, java.util.Map<String, String> input) {
        p.getCustomValues().clear();
        for (var f : type.fields()) {
            String raw = input.get(f.key());
            if (raw == null || raw.isBlank()) continue;
            String v = raw.trim();
            switch (f.type()) {
                case NUMBER -> {
                    try {
                        v = new java.math.BigDecimal(v.replace(",", "")).stripTrailingZeros().toPlainString();
                    } catch (NumberFormatException e) {
                        throw ApiException.badRequest("INVALID_FIELD", f.label() + " must be a number");
                    }
                }
                case YES_NO -> {
                    if (v.equalsIgnoreCase("true") || v.equalsIgnoreCase("yes")) v = "true";
                    else if (v.equalsIgnoreCase("false") || v.equalsIgnoreCase("no")) v = "false";
                    else throw ApiException.badRequest("INVALID_FIELD", f.label() + " must be Yes or No");
                }
                case SELECT -> {
                    String chosen = v;
                    v = f.options().stream().filter(o -> o.equalsIgnoreCase(chosen)).findFirst()
                            .orElseThrow(() -> ApiException.badRequest("INVALID_FIELD",
                                    f.label() + " must be one of: " + String.join(", ", f.options())));
                }
                case TEXT -> {
                    if (v.length() > 300) throw ApiException.badRequest("INVALID_FIELD", f.label() + " is too long (300 characters max)");
                }
            }
            p.getCustomValues().put(f.key(), v);
        }
    }

    private void replaceImages(Property p, List<ImageInput> inputs) {
        if (inputs.size() > MAX_IMAGES) {
            throw ApiException.badRequest("TOO_MANY_IMAGES", "A listing can have at most " + MAX_IMAGES + " photos");
        }
        for (ImageInput in : inputs) {
            String url = in.url().trim();
            if (!(url.startsWith("/uploads/") || url.startsWith("/images/") || url.startsWith("https://"))) {
                throw ApiException.badRequest("INVALID_IMAGE_URL", "Images must be uploaded files or https URLs");
            }
        }
        List<String> wanted = inputs.stream().map(i -> i.url().trim()).toList();
        if (new LinkedHashSet<>(wanted).size() != wanted.size()) {
            throw ApiException.badRequest("DUPLICATE_IMAGE", "The same photo was added twice");
        }
        // keep existing rows where the URL is unchanged, so ids stay stable
        List<PropertyImage> existing = new ArrayList<>(p.getImages());
        List<String> released = existing.stream().map(PropertyImage::getUrl).filter(u -> !wanted.contains(u)).toList();
        if (!released.isEmpty()) events.publishEvent(new com.prabha.landmarks.storage.PhotoCleanup.PhotosReleased(released));
        p.getImages().clear();
        boolean coverChosen = inputs.stream().anyMatch(ImageInput::cover);
        for (int i = 0; i < inputs.size(); i++) {
            ImageInput in = inputs.get(i);
            String url = in.url().trim();
            PropertyImage img = existing.stream().filter(e -> Objects.equals(e.getUrl(), url)).findFirst()
                    .orElseGet(PropertyImage::new);
            img.setProperty(p);
            img.setUrl(url);
            img.setCaption(trim(in.caption()));
            img.setSortOrder(i);
            img.setCover(coverChosen ? in.cover() : i == 0);
            p.getImages().add(img);
        }
        // exactly one cover
        boolean seen = false;
        for (PropertyImage img : p.getImages()) {
            if (img.isCover() && seen) img.setCover(false);
            if (img.isCover()) seen = true;
        }
    }

    // ---------------------------------------------------------------- mappers

    public PropertyCard toCard(Property p) {
        return new PropertyCard(p.getId(), p.getCode(), p.getTitle(), p.getDivision(), p.getCategory(),
                p.getPropertyType(), taxonomy.label(p.getDivision(), p.getCategory(), p.getPropertyType()),
                p.getLocality(), p.getCity(), p.getPrice(), p.isPriceNegotiable(), p.getSecurityDeposit(),
                p.getArea(), p.getAreaUnit(), p.getBedrooms(), p.getBathrooms(), p.getFurnishing(),
                p.getAvailability(), p.getConstructionStatus(), p.getApprovalAuthority(), p.isFeatured(),
                p.getStatus(), p.coverUrl(), p.getImages().size(),
                p.getHighlights().stream().limit(3).toList(),
                p.getViewCount(), p.getPublishedAt(), p.getUpdatedAt());
    }

    public PropertyDetail toDetail(Property p) {
        TypeDto t = taxonomy.find(p.getDivision(), p.getCategory(), p.getPropertyType()).orElse(null);
        return new PropertyDetail(p.getId(), p.getCode(), p.getTitle(), p.getDescription(),
                p.getDivision(), p.getCategory(), p.getPropertyType(), t == null ? p.getPropertyType() : t.label(),
                t != null && t.hasRooms(), t != null && t.isLand(), t != null && t.isOffice(),
                p.getStatus(), p.getAvailability(), p.isFeatured(),
                p.getLocality(), p.getAddress(), p.getCity(), p.getState(), p.getPincode(),
                p.getLatitude(), p.getLongitude(),
                p.getPrice(), p.isPriceNegotiable(), p.getArea(), p.getAreaUnit(),
                p.getPlotArea(), p.getBuiltUpArea(), p.getPlotDimensions(),
                p.getBedrooms(), p.getBathrooms(), p.getBalconies(), p.getFloors(), p.getFloorNumber(),
                p.getFacing(), p.getConstructionStatus(), p.getPossessionDate(), p.getAgeYears(),
                p.getOfficeConfig(), p.getParking(),
                p.getSecurityDeposit(), p.getMaintenanceCharges(), p.getFurnishing(),
                p.getLeaseDurationMonths(), p.getAvailableFrom(), p.getTenantPreference(),
                p.getApprovalAuthority(), p.getApprovalType(), p.getApprovalNumber(), p.getReraNumber(),
                p.getDocumentationDetails(),
                p.getImages().stream().map(i -> new ImageDto(i.getId(), i.getUrl(), i.getCaption(), i.isCover())).toList(),
                List.copyOf(p.getAmenities()), List.copyOf(p.getHighlights()),
                t == null ? List.of() : t.fields().stream()
                        .filter(f -> !blank(p.getCustomValues().get(f.key())))
                        .map(f -> new PropertyDtos.CustomFieldValue(f.key(), f.label(), f.type(), p.getCustomValues().get(f.key()), f.unit()))
                        .toList(),
                java.util.Map.copyOf(p.getCustomValues()),
                p.getViewCount(), p.getPublishedAt(), p.getCreatedAt(), p.getUpdatedAt());
    }

    private static String trim(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    @SuppressWarnings("unused")
    private static boolean positive(BigDecimal b) {
        return b != null && b.signum() > 0;
    }
}
