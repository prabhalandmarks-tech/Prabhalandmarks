/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.property;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.LongAdder;

/**
 * Counts property page views in memory and saves them every 30 seconds in one go,
 * instead of writing to the database on every page view.
 */
@Component
public class ViewCounter {

    private static final Logger log = LoggerFactory.getLogger(ViewCounter.class);

    private final Map<Long, LongAdder> pending = new ConcurrentHashMap<>();
    private final PropertyRepository repo;
    private final TransactionTemplate tx;

    public ViewCounter(PropertyRepository repo, TransactionTemplate tx) {
        this.repo = repo;
        this.tx = tx;
    }

    public void record(Long propertyId) {
        pending.computeIfAbsent(propertyId, k -> new LongAdder()).increment();
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    public void flush() {
        if (pending.isEmpty()) return;
        for (Long id : pending.keySet().toArray(Long[]::new)) {
            LongAdder adder = pending.remove(id);
            long n = adder == null ? 0 : adder.sumThenReset();
            if (n <= 0) continue;
            try {
                tx.executeWithoutResult(s -> repo.addViews(id, n));
            } catch (RuntimeException e) {
                log.warn("Could not save {} view(s) for property {}: {}", n, id, e.getMessage());
            }
        }
    }

    /** Saves anything still counted when the application shuts down. */
    @jakarta.annotation.PreDestroy
    void onShutdown() {
        flush();
    }
}
