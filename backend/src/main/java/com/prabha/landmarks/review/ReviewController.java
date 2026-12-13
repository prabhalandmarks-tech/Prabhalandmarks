/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.review;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PublicCache;
import com.prabha.landmarks.property.Enums.Division;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.TimeUnit;

/** Customer reviews: managed by admins, shown on the home page. */
@RestController
public class ReviewController {

    public record ReviewDto(Long id, String customerName, String dealLabel, Division division, int rating,
                            String body, String propertyCode, boolean published, Instant createdAt) {}

    public record ReviewRequest(
            @NotBlank @Size(max = 80) String customerName,
            @Size(max = 120) String dealLabel,
            Division division,
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(min = 10, max = 1000) String body,
            @Size(max = 20) String propertyCode,
            Boolean published) {}

    public record PublicReviews(long total, double average, List<ReviewDto> items) {}

    private final CustomerReviewRepository repo;
    private final PublicCache cache;
    private final AuditService audit;

    public ReviewController(CustomerReviewRepository repo, PublicCache cache, AuditService audit) {
        this.repo = repo;
        this.cache = cache;
        this.audit = audit;
    }

    @GetMapping("/api/public/reviews")
    public ResponseEntity<PublicReviews> published() {
        PublicReviews body = cache.get("reviews", () -> {
            Double avg = repo.averagePublishedRating();
            return new PublicReviews(repo.countByPublishedTrue(), avg == null ? 0 : Math.round(avg * 10) / 10.0,
                    repo.findByPublishedTrueOrderByCreatedAtDesc(PageRequest.of(0, 12)).stream().map(ReviewController::dto).toList());
        });
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic()).body(body);
    }

    @GetMapping("/api/admin/reviews")
    public List<ReviewDto> all() {
        return repo.findAllByOrderByCreatedAtDesc().stream().map(ReviewController::dto).toList();
    }

    @PostMapping("/api/admin/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ReviewDto create(@Valid @RequestBody ReviewRequest r) {
        CustomerReview review = new CustomerReview();
        apply(review, r);
        repo.save(review);
        audit.log("REVIEW_CREATED", "REVIEW", String.valueOf(review.getId()), review.getCustomerName());
        return dto(review);
    }

    @PutMapping("/api/admin/reviews/{id}")
    @Transactional
    public ReviewDto update(@PathVariable Long id, @Valid @RequestBody ReviewRequest r) {
        CustomerReview review = load(id);
        apply(review, r);
        audit.log("REVIEW_UPDATED", "REVIEW", String.valueOf(id), review.getCustomerName());
        return dto(review);
    }

    @DeleteMapping("/api/admin/reviews/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        CustomerReview review = load(id);
        repo.delete(review);
        cache.invalidate();
        audit.log("REVIEW_DELETED", "REVIEW", String.valueOf(id), review.getCustomerName());
    }

    private void apply(CustomerReview review, ReviewRequest r) {
        review.setCustomerName(r.customerName().trim());
        review.setDealLabel(blankToNull(r.dealLabel()));
        review.setDivision(r.division());
        review.setRating((short) r.rating());
        review.setBody(r.body().trim());
        String code = blankToNull(r.propertyCode());
        review.setPropertyCode(code == null ? null : code.toUpperCase());
        if (r.published() != null) review.setPublished(r.published());
        cache.invalidate();
    }

    private CustomerReview load(Long id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Review"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    static ReviewDto dto(CustomerReview r) {
        return new ReviewDto(r.getId(), r.getCustomerName(), r.getDealLabel(), r.getDivision(), r.getRating(),
                r.getBody(), r.getPropertyCode(), r.isPublished(), r.getCreatedAt());
    }
}
