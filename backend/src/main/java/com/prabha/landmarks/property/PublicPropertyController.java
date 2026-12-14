/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.property.Enums.Category;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.property.PropertyDtos.PropertyDetail;
import com.prabha.landmarks.property.PropertyDtos.TypeDto;
import com.prabha.landmarks.settings.SettingsService;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/public")
public class PublicPropertyController {

    public static final List<String> AMENITIES = List.of(
            "Gated Community", "24x7 Security", "CCTV Surveillance", "Power Backup", "Lift",
            "Covered Parking", "Visitor Parking", "Clubhouse", "Swimming Pool", "Gymnasium",
            "Children's Play Area", "Landscaped Gardens", "Jogging Track", "Indoor Games", "Multipurpose Hall",
            "Rainwater Harvesting", "Sewage Treatment Plant", "24x7 Water Supply", "Gas Pipeline", "Intercom",
            "Fire Safety", "Wi-Fi Ready", "Modular Kitchen", "Wardrobes", "Air Conditioning",
            "Vastu Compliant", "Black Top Roads", "Underground Drainage", "Avenue Plantation", "Compound Wall",
            "Street Lights", "Electricity Connection", "Cafeteria", "Conference Room", "Reception Area",
            "Pantry", "Washrooms", "Service Lift", "Loading Bay", "Main Road Facing");

    public static final List<String> APPROVALS = List.of("HMDA", "DTCP", "RERA", "GHMC", "BMRDA", "Panchayat", "Other");

    public record LocationDto(String locality, String city, long count) {}

    public record Stats(long sales, long rentals, long residential, long commercial, List<LocationDto> locations) {}

    public record Meta(List<TypeDto> types, List<String> amenities, List<String> approvals,
                       Stats stats, Map<String, String> contact) {}

    private final PropertyService service;
    private final PropertyRepository repo;
    private final TaxonomyService taxonomy;
    private final SettingsService settings;
    private final com.prabha.landmarks.common.PublicCache cache;

    public PublicPropertyController(PropertyService service, PropertyRepository repo,
                                    TaxonomyService taxonomy, SettingsService settings, com.prabha.landmarks.common.PublicCache cache) {
        this.service = service;
        this.repo = repo;
        this.taxonomy = taxonomy;
        this.settings = settings;
        this.cache = cache;
    }

    @GetMapping("/properties")
    public ResponseEntity<PageResponse<PropertyCard>> list(@ModelAttribute PropertySearch search,
                                                           @RequestParam(defaultValue = "0") int page,
                                                           @RequestParam(defaultValue = "12") int size) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(30, TimeUnit.SECONDS).cachePublic())
                // identical searches within a minute (or until a listing changes) are answered from memory
                .body(cache.get("search:" + search + ":" + page + ":" + size, () -> service.search(search, page, size, true)));
    }

    @GetMapping("/properties/{code}")
    public PropertyDetail detail(@PathVariable String code) {
        return service.getPublished(code);
    }

    @GetMapping("/properties/{code}/similar")
    public List<PropertyCard> similar(@PathVariable String code) {
        return service.similar(code, 4);
    }

    /** Recently sold (SALES) or rented-out (RENTALS) listings, to show buyers and tenants a track record. */
    public record RecentDeals(long total, List<com.prabha.landmarks.property.PropertyDtos.RecentDeal> items) {}

    @GetMapping("/recent-deals")
    public ResponseEntity<RecentDeals> recentDeals(@RequestParam(defaultValue = "SALES") Division division) {
        RecentDeals body = cache.get("deals-" + division,
                () -> new RecentDeals(repo.countByDivisionAndClosedAtNotNull(division), service.recentDeals(division, 10)));
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic()).body(body);
    }

    @GetMapping("/meta")
    public ResponseEntity<Meta> meta() {
        Meta meta = cache.get("meta", this::buildMeta);
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic()).body(meta);
    }

    private Meta buildMeta() {
        ListingStatus pub = ListingStatus.PUBLISHED;
        List<LocationDto> locations = repo.popularLocations(pub, PageRequest.of(0, 12)).stream()
                .map(l -> new LocationDto(l.getLocality(), l.getCity(), l.getTotal())).toList();
        Stats stats = new Stats(
                repo.countByDivisionAndStatus(Division.SALES, pub),
                repo.countByDivisionAndStatus(Division.RENTALS, pub),
                repo.countByCategoryAndStatus(Category.RESIDENTIAL, pub),
                repo.countByCategoryAndStatus(Category.COMMERCIAL, pub),
                locations);
        return new Meta(taxonomy.active(), AMENITIES, APPROVALS, stats, settings.getAll(SettingsService.PUBLIC));
    }

    @GetMapping("/locations/suggest")
    public List<String> suggest(@RequestParam(defaultValue = "") String q) {
        String term = q.trim();
        if (term.length() < 1 || term.length() > 60) return List.of();
        // All published localities/cities are held in memory (a few hundred at most) and filtered here:
        // answers in microseconds while the visitor types. Names starting with the text come first.
        String t = term.toLowerCase(Locale.ROOT);
        List<String> places = cache.get("places", this::loadPlaces);
        List<String> starts = new ArrayList<>(), contains = new ArrayList<>();
        for (String p : places) {
            String l = p.toLowerCase(Locale.ROOT);
            if (l.startsWith(t)) starts.add(p);
            else if (l.contains(t)) contains.add(p);
        }
        starts.addAll(contains);
        return starts.stream().limit(10).toList();
    }

    private List<String> loadPlaces() {
        Set<String> localities = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        Set<String> cities = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        for (Object[] row : repo.publishedPlaces(ListingStatus.PUBLISHED)) {
            if (row[0] != null) localities.add(((String) row[0]).trim());
            if (row[1] != null) cities.add(((String) row[1]).trim());
        }
        List<String> out = new ArrayList<>(localities);
        cities.stream().filter(c -> !localities.contains(c)).forEach(out::add);
        return List.copyOf(out);
    }
}
