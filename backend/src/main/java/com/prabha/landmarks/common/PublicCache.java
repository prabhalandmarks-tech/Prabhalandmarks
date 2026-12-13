/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.common;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Supplier;

/**
 * Short-lived in-memory cache for what every visitor sees the same way: search result pages,
 * home-page data, locality suggestions and property pages. Any admin change clears it
 * (after the change is committed), so visitors never see stale data for more than a moment.
 */
@Component
public class PublicCache {

    private final Cache<String, Object> cache = Caffeine.newBuilder()
            .maximumSize(5_000)
            .expireAfterWrite(Duration.ofSeconds(60))
            .recordStats()
            .build();

    /** Bumped on every invalidation, so a result computed from old data is never stored after a change. */
    private final AtomicLong generation = new AtomicLong();

    @SuppressWarnings("unchecked")
    public <T> T get(String key, Supplier<T> loader) {
        Object hit = cache.getIfPresent(key);
        if (hit != null) return (T) hit;
        long gen = generation.get();
        T value = loader.get();
        if (value != null && gen == generation.get()) cache.put(key, value);
        return value;
    }

    /** Clears everything once the current transaction commits (or right away if there is none). */
    public void invalidate() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            generation.incrementAndGet(); // stop in-flight reads from caching pre-change data
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    clear();
                }
            });
        } else {
            clear();
        }
    }

    private void clear() {
        generation.incrementAndGet();
        cache.invalidateAll();
    }

    public String stats() {
        return cache.stats().toString();
    }
}
