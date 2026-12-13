/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.storage;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.config.AppProperties;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Stores property photos on the local disk under app.storage.dir and serves them at /uploads/**.
 * Replace with an S3 / GCS implementation for multi-server deployments.
 * Images are resized and compressed in the browser before upload.
 */
@RestController
@RequestMapping("/api/admin/uploads")
public class UploadController {

    public record UploadResult(String url, long size, String originalName) {}

    private final AppProperties props;
    private final AuditService audit;
    private final PhotoVault vault;

    public UploadController(AppProperties props, AuditService audit, PhotoVault vault) {
        this.props = props;
        this.audit = audit;
        this.vault = vault;
    }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public List<UploadResult> upload(@RequestParam("files") List<MultipartFile> files) throws IOException {
        if (files == null || files.isEmpty()) throw ApiException.badRequest("NO_FILES", "Choose at least one image");
        if (files.size() > 20) throw ApiException.badRequest("TOO_MANY_FILES", "Upload up to 20 images at a time");

        LocalDate today = LocalDate.now();
        Path dir = Path.of(props.storage().dir(), "properties", String.valueOf(today.getYear()),
                String.format("%02d", today.getMonthValue())).toAbsolutePath().normalize();
        Files.createDirectories(dir);

        List<UploadResult> out = new ArrayList<>();
        for (MultipartFile f : files) {
            if (f.isEmpty()) continue;
            if (f.getSize() > props.storage().maxFileSizeBytes()) {
                throw ApiException.badRequest("FILE_TOO_LARGE", f.getOriginalFilename() + " is larger than 10 MB");
            }
            String ext = detectImageExtension(f);
            if (ext == null) {
                throw ApiException.badRequest("UNSUPPORTED_FILE",
                        (f.getOriginalFilename() == null ? "File" : f.getOriginalFilename()) + " is not a JPG, PNG or WebP image");
            }
            String name = UUID.randomUUID() + "." + ext;
            Path target = dir.resolve(name).normalize();
            if (!target.startsWith(dir)) throw ApiException.badRequest("INVALID_PATH", "Invalid file name");
            try (InputStream in = f.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            String url = "/uploads/properties/" + today.getYear() + "/" + String.format("%02d", today.getMonthValue()) + "/" + name;
            vault.save(url.substring("/uploads/".length()), target);
            out.add(new UploadResult(url, f.getSize(), f.getOriginalFilename()));
        }
        audit.log("IMAGES_UPLOADED", "UPLOAD", null, out.size() + " image(s)");
        return out;
    }

    /** Checks the file's magic bytes rather than trusting the client-supplied content type. */
    private static String detectImageExtension(MultipartFile f) throws IOException {
        byte[] h = new byte[12];
        int n;
        try (InputStream in = f.getInputStream()) {
            n = in.readNBytes(h, 0, h.length);
        }
        if (n >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return "jpg";
        if (n >= 8 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return "png";
        if (n >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') return "webp";
        return null;
    }
}
