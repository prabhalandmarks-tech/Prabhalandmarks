/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.storage;

import com.prabha.landmarks.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Keeps a copy of every uploaded photo original in the database and puts missing files back on startup.
 * Needed only on hosts whose disk is wiped on restart (Render free plan). Thumbnails are rebuilt on demand,
 * so only originals are stored. Off unless app.storage.db-copy=true.
 */
@Component
public class PhotoVault {

    private static final Logger log = LoggerFactory.getLogger(PhotoVault.class);

    private final JdbcTemplate jdbc;
    private final Path root;
    private final boolean enabled;

    public PhotoVault(JdbcTemplate jdbc, AppProperties props, @Value("${app.storage.db-copy:false}") boolean enabled) {
        this.jdbc = jdbc;
        this.root = Path.of(props.storage().dir()).toAbsolutePath().normalize();
        this.enabled = enabled;
    }

    public boolean enabled() {
        return enabled;
    }

    /** relativePath like "properties/2026/12/uuid.jpg" */
    public void save(String relativePath, Path file) throws IOException {
        if (!enabled) return;
        jdbc.update("INSERT INTO stored_photos (path, data) VALUES (?, ?) ON CONFLICT (path) DO NOTHING",
                relativePath, Files.readAllBytes(file));
    }

    public void delete(String relativePath) {
        if (!enabled) return;
        jdbc.update("DELETE FROM stored_photos WHERE path = ?", relativePath);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void restoreMissing() {
        if (!enabled) return;
        List<String> paths = jdbc.queryForList("SELECT path FROM stored_photos", String.class);
        int restored = 0;
        for (String p : paths) {
            Path target = root.resolve(p).normalize();
            if (!target.startsWith(root) || Files.exists(target)) continue;
            try {
                byte[] data = jdbc.queryForObject("SELECT data FROM stored_photos WHERE path = ?", byte[].class, p);
                Files.createDirectories(target.getParent());
                Files.write(target, data);
                restored++;
            } catch (Exception ex) {
                log.warn("Could not restore photo {}: {}", p, ex.toString());
            }
        }
        log.info("Photo copies: {} stored in the database, {} restored to disk", paths.size(), restored);
    }
}
