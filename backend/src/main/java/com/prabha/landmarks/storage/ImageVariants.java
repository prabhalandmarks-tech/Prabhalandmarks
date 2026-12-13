/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.storage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Smaller renditions of uploaded photos, made on first request and kept on disk next to the original:
 * {@code photo-sm.jpg} (480px wide, cards and thumbnails) and {@code photo-md.jpg} (1000px, link previews, tablets).
 * Listing cards load these instead of the full photo, which matters on mobile data.
 */
@Component
public class ImageVariants {

    private static final Logger log = LoggerFactory.getLogger(ImageVariants.class);

    /** Matches a variant file name: group 1 = original base name, group 2 = size, group 3 = extension. */
    public static final Pattern VARIANT = Pattern.compile("^(.+)-(sm|md)\\.(jpg|jpeg|png)$", Pattern.CASE_INSENSITIVE);

    public static final Map<String, Integer> WIDTHS = Map.of("sm", 480, "md", 1000);

    /** Refuse to decode absurdly large images (memory safety). */
    private static final long MAX_PIXELS = 40_000_000L;

    private final Map<Path, Object> locks = new ConcurrentHashMap<>();

    /**
     * Returns the variant file for {@code variant}, creating it from {@code original} if needed.
     * Returns {@code original} when the photo is already small enough or cannot be resized.
     */
    public Path getOrCreate(Path original, Path variant, String size) {
        if (Files.exists(variant)) return variant;
        Integer width = WIDTHS.get(size.toLowerCase());
        if (width == null) return original;
        Object lock = locks.computeIfAbsent(variant, k -> new Object());
        try {
            synchronized (lock) {
                if (Files.exists(variant)) return variant;
                return resize(original, variant, width) ? variant : original;
            }
        } finally {
            locks.remove(variant);
        }
    }

    private boolean resize(Path original, Path variant, int targetWidth) {
        try {
            BufferedImage src = readSafely(original);
            if (src == null || src.getWidth() <= targetWidth) return false;
            int h = Math.max(1, Math.round(src.getHeight() * (targetWidth / (float) src.getWidth())));
            boolean png = variant.getFileName().toString().toLowerCase().endsWith(".png");
            BufferedImage out = new BufferedImage(targetWidth, h, png ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
            Graphics2D g = out.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            if (!png) {
                g.setColor(java.awt.Color.WHITE);
                g.fillRect(0, 0, targetWidth, h);
            }
            g.drawImage(src, 0, 0, targetWidth, h, null);
            g.dispose();

            Path tmp = Files.createTempFile(variant.getParent(), ".variant-", ".tmp");
            try {
                if (png) ImageIO.write(out, "png", tmp.toFile());
                else writeJpeg(out, tmp, 0.82f);
                Files.move(tmp, variant, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(tmp);
            }
            return true;
        } catch (IOException | RuntimeException e) {
            log.warn("Could not create image variant {}: {}", variant.getFileName(), e.toString());
            return false;
        }
    }

    private static BufferedImage readSafely(Path file) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(file.toFile())) {
            if (in == null) return null;
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) return null; // e.g. WebP, which the JDK cannot decode: serve the original
            ImageReader reader = readers.next();
            try {
                reader.setInput(in, true, true);
                if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) return null;
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        }
    }

    private static void writeJpeg(BufferedImage img, Path target, float quality) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        try (ImageOutputStream out = ImageIO.createImageOutputStream(target.toFile())) {
            writer.setOutput(out);
            ImageWriteParam p = writer.getDefaultWriteParam();
            p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            p.setCompressionQuality(quality);
            writer.write(null, new IIOImage(img, null, null), p);
        } finally {
            writer.dispose();
        }
    }

    /** For a stored file name, the variant names that may exist next to it. */
    public static String[] variantNames(String fileName) {
        int dot = fileName.lastIndexOf('.');
        if (dot < 0) return new String[0];
        String base = fileName.substring(0, dot), ext = fileName.substring(dot);
        return new String[]{base + "-sm" + ext, base + "-md" + ext};
    }

    public static Matcher match(String fileName) {
        return VARIANT.matcher(fileName);
    }
}
