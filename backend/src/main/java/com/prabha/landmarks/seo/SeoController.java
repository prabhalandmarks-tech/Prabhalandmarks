/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.seo;

import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.property.Enums.Division;
import com.prabha.landmarks.property.Enums.ListingStatus;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.PropertyRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Search-engine and link-preview support for the single-page app.
 * <ul>
 *   <li>{@code /share/p/{code}}: a tiny HTML page with that property's Open Graph tags, so WhatsApp, Facebook and
 *       others show its photo, title and price. Visitors are redirected to the real property page immediately.</li>
 *   <li>{@code /sitemap.xml} and {@code /robots.txt}.</li>
 * </ul>
 */
@RestController
public class SeoController {

    private static final MediaType HTML_UTF8 = MediaType.parseMediaType("text/html;charset=UTF-8");

    private static final List<String> STATIC_PAGES = List.of("/", "/sales", "/rentals", "/pricing", "/about", "/contact");

    private final PropertyRepository properties;
    private final String site;

    public SeoController(PropertyRepository properties, AppProperties props) {
        this.properties = properties;
        this.site = props.frontendUrl().replaceAll("/+$", "");
    }

    @GetMapping(value = "/share/p/{code}", produces = "text/html;charset=UTF-8")
    @Transactional(readOnly = true)
    public ResponseEntity<String> share(@PathVariable String code) {
        String safeCode = code.replaceAll("[^A-Za-z0-9]", "");
        String target = site + "/property/" + safeCode;
        Property p = properties.findByCodeAndStatus(safeCode, ListingStatus.PUBLISHED).orElse(null);
        if (p == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).contentType(HTML_UTF8)
                    .body(page("Prabha Landmarks", "Verified properties for sale and rent across Hyderabad.",
                            site + "/images/og-cover.jpg", site + "/"));
        }
        String price = p.getDivision() == Division.RENTALS ? rupees(p.getPrice()) + "/month" : rupees(p.getPrice());
        String where = String.join(", ", nonBlank(p.getLocality()), nonBlank(p.getCity())).replaceAll("^, |, $", "");
        String title = p.getTitle() + " | " + price;
        String desc = (p.getDivision() == Division.RENTALS ? "For rent" : "For sale") + " in " + where + " · "
                + p.getCode() + ". " + summary(p.getDescription());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePublic())
                .contentType(HTML_UTF8)
                .body(page(title, desc, absoluteImage(p.coverUrl()), target));
    }

    @GetMapping(value = "/sitemap.xml", produces = "application/xml;charset=UTF-8")
    @Transactional(readOnly = true)
    public ResponseEntity<String> sitemap() {
        DateTimeFormatter day = DateTimeFormatter.ISO_LOCAL_DATE.withZone(ZoneOffset.UTC);
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
                .append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        STATIC_PAGES.forEach(path -> xml.append("  <url><loc>").append(site).append(path).append("</loc></url>\n"));
        for (var e : properties.sitemapEntries(ListingStatus.PUBLISHED)) {
            xml.append("  <url><loc>").append(site).append("/property/").append(e.getCode()).append("</loc>");
            if (e.getUpdatedAt() != null) xml.append("<lastmod>").append(day.format(e.getUpdatedAt())).append("</lastmod>");
            xml.append("</url>\n");
        }
        xml.append("</urlset>\n");
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(xml.toString());
    }

    @GetMapping(value = "/robots.txt", produces = "text/plain;charset=UTF-8")
    public String robots() {
        return """
                User-agent: *
                Allow: /
                Disallow: /admin
                Disallow: /account
                Disallow: /share/
                Disallow: /unsubscribe

                Sitemap: %s/sitemap.xml
                """.formatted(site);
    }

    // ------------------------------------------------------------------ helpers

    private String page(String title, String desc, String image, String url) {
        String t = HtmlUtils.htmlEscape(title), d = HtmlUtils.htmlEscape(desc),
                i = HtmlUtils.htmlEscape(image), u = HtmlUtils.htmlEscape(url);
        return """
                <!doctype html>
                <html lang="en"><head>
                <meta charset="utf-8">
                <title>%1$s</title>
                <meta name="description" content="%2$s">
                <meta name="robots" content="noindex">
                <link rel="canonical" href="%4$s">
                <meta property="og:type" content="website">
                <meta property="og:site_name" content="Prabha Landmarks">
                <meta property="og:title" content="%1$s">
                <meta property="og:description" content="%2$s">
                <meta property="og:image" content="%3$s">
                <meta property="og:url" content="%4$s">
                <meta name="twitter:card" content="summary_large_image">
                <meta http-equiv="refresh" content="0;url=%4$s">
                </head><body>
                <p><a href="%4$s">%1$s</a></p>
                <script>location.replace(%5$s)</script>
                </body></html>
                """.formatted(t, d, i, u, jsString(url));
    }

    private String absoluteImage(String url) {
        if (url == null || url.isBlank()) return site + "/images/og-cover.jpg";
        if (url.startsWith("https://images.unsplash.com")) return url.replaceAll("([?&])w=\\d+", "$1w=1200");
        if (url.startsWith("http")) return url;
        // Uploaded JPG/PNG photos have a lighter 1000px rendition, which link previews load faster.
        String abs = site + url;
        return url.startsWith("/uploads/") && url.matches(".*\\.(jpg|jpeg|png)$")
                ? abs.replaceAll("\\.(jpg|jpeg|png)$", "-md.$1") : abs;
    }

    public static String rupees(BigDecimal v) {
        if (v == null) return "Price on request";
        if (v.compareTo(BigDecimal.valueOf(10_000_000)) >= 0) return "₹" + trim(v.divide(BigDecimal.valueOf(10_000_000), 2, RoundingMode.HALF_UP)) + " Cr";
        if (v.compareTo(BigDecimal.valueOf(100_000)) >= 0) return "₹" + trim(v.divide(BigDecimal.valueOf(100_000), 2, RoundingMode.HALF_UP)) + " L";
        return "₹" + NumberFormat.getIntegerInstance(Locale.forLanguageTag("en-IN")).format(v);
    }

    private static String trim(BigDecimal d) {
        return d.stripTrailingZeros().toPlainString();
    }

    private static String summary(String text) {
        if (text == null) return "";
        String t = text.replaceAll("\\s+", " ").trim();
        return t.length() <= 160 ? t : t.substring(0, 157).replaceAll("\\s\\S*$", "") + "…";
    }

    private static String nonBlank(String s) {
        return s == null ? "" : s.trim();
    }

    private static String jsString(String s) {
        return s.chars().mapToObj(c -> c < 128 && Character.isLetterOrDigit(c) || "/:.-_".indexOf(c) >= 0
                        ? String.valueOf((char) c) : String.format("\\u%04x", c))
                .collect(Collectors.joining("", "\"", "\""));
    }
}
