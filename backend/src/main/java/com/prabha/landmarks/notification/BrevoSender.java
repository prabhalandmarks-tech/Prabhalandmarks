/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.notification;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Sends email through Brevo's HTTPS API (port 443). Used where SMTP ports are blocked, e.g. Render's free plan.
 * Active only when BREVO_API_KEY is set; otherwise the app uses SMTP as before.
 */
@Component
public class BrevoSender {

    private static final URI ENDPOINT = URI.create("https://api.brevo.com/v3/smtp/email");

    private final String apiKey;
    private final String logoUrl;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public BrevoSender(@Value("${app.mail.brevo-api-key:}") String apiKey,
                       @Value("${app.frontend-url}") String frontendUrl) {
        this.apiKey = apiKey == null ? "" : apiKey.strip();
        this.logoUrl = frontendUrl.replaceAll("/+$", "") + "/images/email-logo.png";
    }

    public boolean enabled() {
        return !apiKey.isEmpty();
    }

    public void send(String fromEmail, String fromName, String to, String replyTo,
                     String subject, String html, String text) throws Exception {
        // the API has no inline attachments, so the logo is loaded from the website instead
        String body = "{"
                + "\"sender\":{\"name\":" + json(fromName) + ",\"email\":" + json(fromEmail) + "},"
                + "\"to\":[{\"email\":" + json(to) + "}],"
                + (replyTo == null ? "" : "\"replyTo\":{\"email\":" + json(replyTo) + "},")
                + "\"subject\":" + json(subject) + ","
                + "\"htmlContent\":" + json(html.replace("cid:logo", logoUrl)) + ","
                + "\"textContent\":" + json(text)
                + "}";
        HttpRequest req = HttpRequest.newBuilder(ENDPOINT)
                .timeout(Duration.ofSeconds(20))
                .header("api-key", apiKey)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) {
            throw new IllegalStateException("Brevo " + res.statusCode() + ": " + res.body());
        }
    }

    static String json(String s) {
        if (s == null) return "null";
        StringBuilder b = new StringBuilder(s.length() + 16).append('"');
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                default -> {
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
                }
            }
        }
        return b.append('"').toString();
    }
}
