/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class ImageVariantsTest {

    private final ImageVariants variants = new ImageVariants();

    @Test
    void makesSmallerRenditionsOnceAndReusesThem(@TempDir Path dir) throws Exception {
        Path original = dir.resolve("photo.jpg");
        ImageIO.write(new BufferedImage(1600, 1200, BufferedImage.TYPE_INT_RGB), "jpg", original.toFile());

        Path md = variants.getOrCreate(original, dir.resolve("photo-md.jpg"), "md");
        assertEquals(dir.resolve("photo-md.jpg"), md);
        BufferedImage out = ImageIO.read(md.toFile());
        assertEquals(1000, out.getWidth());
        assertEquals(750, out.getHeight());

        Path sm = variants.getOrCreate(original, dir.resolve("photo-sm.jpg"), "sm");
        assertEquals(480, ImageIO.read(sm.toFile()).getWidth());

        long made = Files.getLastModifiedTime(md).toMillis();
        assertEquals(made, Files.getLastModifiedTime(variants.getOrCreate(original, md, "md")).toMillis());
    }

    @Test
    void servesTheOriginalWhenItIsAlreadySmall(@TempDir Path dir) throws Exception {
        Path original = dir.resolve("small.jpg");
        ImageIO.write(new BufferedImage(400, 300, BufferedImage.TYPE_INT_RGB), "jpg", original.toFile());
        assertEquals(original, variants.getOrCreate(original, dir.resolve("small-md.jpg"), "md"));
        assertFalse(Files.exists(dir.resolve("small-md.jpg")));
    }

    @Test
    void servesTheOriginalWhenItCannotBeDecoded(@TempDir Path dir) throws Exception {
        Path original = dir.resolve("broken.jpg");
        Files.writeString(original, "not really an image");
        assertEquals(original, variants.getOrCreate(original, dir.resolve("broken-sm.jpg"), "sm"));
    }

    @Test
    void recognisesVariantNames() {
        assertTrue(ImageVariants.match("abc-sm.jpg").matches());
        assertTrue(ImageVariants.match("abc-md.PNG").matches());
        assertFalse(ImageVariants.match("abc.jpg").matches());
        assertFalse(ImageVariants.match("abc-lg.jpg").matches());
        assertArrayEquals(new String[]{"abc-sm.jpg", "abc-md.jpg"}, ImageVariants.variantNames("abc.jpg"));
    }
}
