/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.storage;

import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.property.PropertyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

/**
 * Deletes uploaded photo files (and their -sm/-md renditions) that no listing uses any more:
 * right after a listing is deleted or its photos are replaced, and nightly for uploads that were
 * never attached to a listing (for example a wizard that was abandoned).
 */
@Component
public class PhotoCleanup {

    /** Published when photos are removed from a listing. Files are only deleted after the change commits. */
    public record PhotosReleased(List<String> urls) {}

    private static final Logger log = LoggerFactory.getLogger(PhotoCleanup.class);
    private static final String PREFIX = "/uploads/";
    /** Leave fresh uploads alone: an admin may still be filling in the wizard. */
    private static final Duration GRACE = Duration.ofHours(48);

    private final PropertyRepository properties;
    private final Path root;

    private final PhotoVault vault;
    private final com.prabha.landmarks.marketing.MarketingPostRepository posts;

    public PhotoCleanup(PropertyRepository properties, AppProperties props, PhotoVault vault,
                        com.prabha.landmarks.marketing.MarketingPostRepository posts) {
        this.properties = properties;
        this.vault = vault;
        this.posts = posts;
        this.root = Path.of(props.storage().dir()).toAbsolutePath().normalize();
    }

    @TransactionalEventListener
    public void onReleased(PhotosReleased e) {
        for (String url : e.urls()) {
            if (url == null || !url.startsWith(PREFIX)) continue;
            if (properties.countImageUses(url) > 0) continue; // still used by another listing
            if (posts.countByImageUrl(url) > 0) continue; // used by an offer / update post
            if (properties.pendingChangeTexts().stream().anyMatch(t -> t.contains(url))) continue; // in an edit awaiting approval
            deleteWithVariants(url);
        }
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "Asia/Kolkata")
    public void sweepUnused() {
        Path dir = root.resolve("properties");
        if (!Files.isDirectory(dir)) return;
        Set<String> used = new HashSet<>(properties.uploadedImageUrls());
        used.addAll(posts.imageUrls()); // photos of offer / update posts
        List<String> held = properties.pendingChangeTexts();
        Instant cutoff = Instant.now().minus(GRACE);
        int removed = 0;
        try (Stream<Path> files = Files.walk(dir)) {
            for (Path f : (Iterable<Path>) files.filter(Files::isRegularFile)::iterator) {
                String name = f.getFileName().toString();
                if (name.startsWith(".") || ImageVariants.match(name).matches()) continue; // variants go with their original
                if (Files.getLastModifiedTime(f).toInstant().isAfter(cutoff)) continue;
                String url = PREFIX + root.relativize(f).toString().replace('\\', '/');
                if (used.contains(url) || held.stream().anyMatch(t -> t.contains(url))) continue;
                if (deleteWithVariants(url)) removed++;
            }
        } catch (IOException ex) {
            log.warn("Photo sweep failed: {}", ex.toString());
        }
        if (removed > 0) log.info("Removed {} unused uploaded photo(s)", removed);
    }

    private boolean deleteWithVariants(String url) {
        Path file = root.resolve(url.substring(PREFIX.length())).normalize();
        if (!file.startsWith(root)) return false;
        try {
            boolean deleted = Files.deleteIfExists(file);
            vault.delete(url.substring(PREFIX.length()));
            for (String v : ImageVariants.variantNames(file.getFileName().toString())) {
                Files.deleteIfExists(file.resolveSibling(v));
            }
            return deleted;
        } catch (IOException ex) {
            log.warn("Could not delete {}: {}", url, ex.toString());
            return false;
        }
    }
}
