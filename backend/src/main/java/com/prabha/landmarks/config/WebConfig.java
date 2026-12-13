/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.config;

import com.prabha.landmarks.storage.ImageVariants;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import java.io.IOException;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AppProperties props;
    private final ImageVariants variants;

    public WebConfig(AppProperties props, ImageVariants variants) {
        this.props = props;
        this.variants = variants;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Path.of(props.storage().dir()).toAbsolutePath().normalize().toUri().toString();
        if (!location.endsWith("/")) location = location + "/";
        // Uploaded file names are random UUIDs, so they can be cached forever.
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location)
                .setCacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                .resourceChain(false)
                .addResolver(new VariantResolver(variants));
    }

    /**
     * Serves {@code name-sm.jpg} / {@code name-md.jpg}: generated from {@code name.jpg} on first request.
     * Falls back to the original when a smaller version cannot be made (WebP, already small, older uploads).
     */
    static final class VariantResolver extends PathResourceResolver {
        private final ImageVariants variants;

        VariantResolver(ImageVariants variants) {
            this.variants = variants;
        }

        @Override
        protected Resource getResource(String resourcePath, Resource location) throws IOException {
            Resource direct = super.getResource(resourcePath, location);
            if (direct != null) return direct;

            int slash = resourcePath.lastIndexOf('/');
            String dir = slash >= 0 ? resourcePath.substring(0, slash + 1) : "";
            Matcher m = ImageVariants.match(resourcePath.substring(slash + 1));
            if (!m.matches()) return null;

            // super.getResource performs the path-traversal checks for the original.
            Resource original = super.getResource(dir + m.group(1) + "." + m.group(3), location);
            if (original == null) return null;
            Path originalPath = original.getFile().toPath();
            Path variantPath = originalPath.resolveSibling(resourcePath.substring(slash + 1));
            return new FileSystemResource(variants.getOrCreate(originalPath, variantPath, m.group(2)));
        }
    }
}
