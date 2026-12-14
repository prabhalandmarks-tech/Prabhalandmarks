/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.marketing;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PublicCache;
import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.notification.NotificationService;
import com.prabha.landmarks.storage.PhotoCleanup;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Async;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

/** Offers and updates: managed by admins, shown on the home page, optionally emailed to customers. */
@RestController
public class MarketingController {

    private static final Logger log = LoggerFactory.getLogger(MarketingController.class);

    public record PostDto(Long id, String title, String body, String imageUrl, String ctaLabel, String ctaUrl, String tag,
                          boolean published, Instant emailedAt, int emailSent, int emailFailed, boolean sending,
                          Instant createdAt) {}

    public record PostRequest(
            @NotBlank @Size(max = 140) String title,
            @NotBlank @Size(min = 10, max = 4000) String body,
            @Size(max = 500) String imageUrl,
            @Size(max = 40) String ctaLabel,
            @Size(max = 500) @Pattern(regexp = "^$|^/.*|^https?://.*", message = "Use a link starting with / or https://") String ctaUrl,
            @Size(max = 30) String tag,
            Boolean published) {}

    public record Audience(long recipients) {}

    public record SendResult(long recipients) {}

    public record Unsubscribe(@NotBlank String u, @NotBlank String t) {}

    private final MarketingPostRepository repo;
    private final UserRepository users;
    private final NotificationService notifications;
    private final UnsubscribeTokens tokens;
    private final PublicCache cache;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final AppProperties props;
    private final MarketingController self;
    /** Posts whose campaign is being sent right now (guards against a double click sending twice). */
    private static final Set<Long> SENDING = ConcurrentHashMap.newKeySet();

    public MarketingController(MarketingPostRepository repo, UserRepository users, NotificationService notifications,
                               UnsubscribeTokens tokens, PublicCache cache, AuditService audit,
                               ApplicationEventPublisher events, AppProperties props,
                               @org.springframework.context.annotation.Lazy MarketingController self) {
        this.repo = repo;
        this.users = users;
        this.notifications = notifications;
        this.tokens = tokens;
        this.cache = cache;
        this.audit = audit;
        this.events = events;
        this.props = props;
        this.self = self;
    }

    // ------------------------------------------------------------------ public

    @GetMapping("/api/public/posts")
    public ResponseEntity<List<PostDto>> published() {
        List<PostDto> body = cache.get("posts", () -> repo.findByPublishedTrueOrderByCreatedAtDesc(PageRequest.of(0, 12))
                .stream().map(MarketingController::dto).toList());
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS).cachePublic()).body(body);
    }

    @PostMapping("/api/public/unsubscribe")
    @Transactional
    public void unsubscribe(@Valid @RequestBody Unsubscribe r) {
        long id;
        try {
            id = Long.parseLong(r.u());
        } catch (NumberFormatException e) {
            throw ApiException.badRequest("INVALID_LINK", "This unsubscribe link is not valid");
        }
        if (!tokens.valid(id, r.t())) throw ApiException.badRequest("INVALID_LINK", "This unsubscribe link is not valid");
        users.findById(id).ifPresent(u -> {
            if (!u.isMarketingOptOut()) {
                u.setMarketingOptOut(true);
                audit.logAs(u.getId(), u.getFullName(), "MARKETING_UNSUBSCRIBED", "Unsubscribed from marketing emails");
            }
        });
    }

    // ------------------------------------------------------------------ admin

    @GetMapping("/api/admin/posts")
    public List<PostDto> all() {
        return repo.findAllByOrderByCreatedAtDesc().stream().map(MarketingController::dto).toList();
    }

    @GetMapping("/api/admin/posts/audience")
    public Audience audience() {
        return new Audience(users.marketingAudience().size());
    }

    @PostMapping("/api/admin/posts")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PostDto create(@Valid @RequestBody PostRequest r) {
        MarketingPost p = new MarketingPost();
        apply(p, r);
        repo.save(p);
        audit.log("POST_CREATED", "POST", p.getId(), p.getTitle());
        return dto(p);
    }

    @PutMapping("/api/admin/posts/{id}")
    @Transactional
    public PostDto update(@PathVariable Long id, @Valid @RequestBody PostRequest r) {
        MarketingPost p = load(id);
        String oldImage = p.getImageUrl();
        apply(p, r);
        if (oldImage != null && !oldImage.equals(p.getImageUrl())) events.publishEvent(new PhotoCleanup.PhotosReleased(List.of(oldImage)));
        audit.log("POST_UPDATED", "POST", id, p.getTitle());
        return dto(p);
    }

    /** Removes the post and its photo for good. */
    @DeleteMapping("/api/admin/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        MarketingPost p = load(id);
        repo.delete(p);
        cache.invalidate();
        if (p.getImageUrl() != null) events.publishEvent(new PhotoCleanup.PhotosReleased(List.of(p.getImageUrl())));
        audit.log("POST_DELETED", "POST", id, p.getTitle());
    }

    /** Starts emailing the post to all subscribed customers; the admin page polls the counts. */
    @PostMapping("/api/admin/posts/{id}/send")
    public SendResult send(@PathVariable Long id) {
        MarketingPost p = load(id);
        if (!p.isPublished()) throw ApiException.badRequest("NOT_PUBLISHED", "Publish the post before emailing it");
        if (!notifications.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_NOT_CONFIGURED", "Email is not configured on the server");
        }
        var audience = users.marketingAudience();
        if (audience.isEmpty()) throw ApiException.badRequest("NO_RECIPIENTS", "No customers with an email address to send to");
        if (!SENDING.add(id)) throw new ApiException(HttpStatus.CONFLICT, "ALREADY_SENDING", "This post is already being sent");
        audit.log("POST_EMAILED", "POST", id, p.getTitle() + " to " + audience.size() + " customers");
        self.sendInBackground(id, audience);
        return new SendResult(audience.size());
    }

    @Async
    public void sendInBackground(Long id, List<com.prabha.landmarks.user.User> audience) {
        try {
            MarketingPost p = repo.findById(id).orElse(null);
            if (p == null) return;
            String site = props.frontendUrl().replaceAll("/+$", "");
            var result = notifications.sendCampaign(p, audience,
                    uid -> site + "/unsubscribe?u=" + uid + "&t=" + tokens.token(uid));
            repo.findById(id).ifPresent(fresh -> {
                fresh.setEmailedAt(Instant.now());
                fresh.setEmailSent(fresh.getEmailSent() + result.sent());
                fresh.setEmailFailed(fresh.getEmailFailed() + result.failed());
                repo.save(fresh);
            });
        } catch (Exception e) {
            log.error("Campaign for post {} stopped: {}", id, e.toString());
        } finally {
            SENDING.remove(id);
        }
    }

    private void apply(MarketingPost p, PostRequest r) {
        p.setTitle(r.title().trim());
        p.setBody(r.body().trim());
        p.setImageUrl(blankToNull(r.imageUrl()));
        p.setCtaLabel(blankToNull(r.ctaLabel()));
        p.setCtaUrl(blankToNull(r.ctaUrl()));
        p.setTag(blankToNull(r.tag()));
        if (r.published() != null) p.setPublished(r.published());
        cache.invalidate();
    }

    private MarketingPost load(Long id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Post"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    static PostDto dto(MarketingPost p) {
        return new PostDto(p.getId(), p.getTitle(), p.getBody(), p.getImageUrl(), p.getCtaLabel(), p.getCtaUrl(), p.getTag(),
                p.isPublished(), p.getEmailedAt(), p.getEmailSent(), p.getEmailFailed(), SENDING.contains(p.getId()),
                p.getCreatedAt());
    }
}
