/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Razorpay payment gateway (https://razorpay.com/docs/api/orders/).
 * Keys come from RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET (Razorpay Dashboard -> Account & Settings -> API keys);
 * RAZORPAY_WEBHOOK_SECRET is the secret typed when adding the webhook. Test keys (rzp_test_...) take no real money.
 */
@Component
public class RazorpayClient {

    private static final Logger log = LoggerFactory.getLogger(RazorpayClient.class);
    private static final String API = "https://api.razorpay.com/v1";

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final JsonMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public RazorpayClient(@Value("${app.razorpay.key-id:}") String keyId,
                          @Value("${app.razorpay.key-secret:}") String keySecret,
                          @Value("${app.razorpay.webhook-secret:}") String webhookSecret,
                          JsonMapper json) {
        this.keyId = keyId == null ? "" : keyId.strip();
        this.keySecret = keySecret == null ? "" : keySecret.strip();
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.strip();
        this.json = json;
    }

    public boolean configured() {
        return !keyId.isEmpty() && !keySecret.isEmpty();
    }

    /** The public key id; safe to send to the browser. */
    public String keyId() {
        return keyId;
    }

    public boolean testMode() {
        return keyId.startsWith("rzp_test_");
    }

    /** Creates an order and returns its id (order_...). */
    public String createOrder(long amountPaise, String receipt, Map<String, String> notes) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amountPaise);
        body.put("currency", "INR");
        body.put("receipt", receipt);
        body.put("notes", notes);
        HttpResponse<String> res = http.send(request("/orders")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
                .build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() / 100 != 2) {
            throw new IllegalStateException("Razorpay order failed (" + res.statusCode() + "): " + res.body());
        }
        Object id = json.readValue(res.body(), Map.class).get("id");
        if (id == null) throw new IllegalStateException("Razorpay order response has no id");
        return id.toString();
    }

    /** The payment's method (upi, card, netbanking...), or null if Razorpay can't be reached. */
    public String paymentMethod(String paymentId) {
        try {
            HttpResponse<String> res = http.send(request("/payments/" + paymentId).GET().build(), HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() / 100 != 2) return null;
            Object m = json.readValue(res.body(), Map.class).get("method");
            return m == null ? null : m.toString();
        } catch (Exception e) {
            log.warn("Could not read Razorpay payment {}: {}", paymentId, e.getMessage());
            return null;
        }
    }

    /** Checks the signature Razorpay Checkout returns after a successful payment. */
    public boolean validPayment(String orderId, String paymentId, String signature) {
        if (!configured() || orderId == null || paymentId == null || signature == null) return false;
        return same(hmac(keySecret, orderId + "|" + paymentId), signature);
    }

    /** Checks the X-Razorpay-Signature header of a webhook call against its raw body. */
    public boolean validWebhook(String body, String signature) {
        if (webhookSecret.isEmpty() || body == null || signature == null) return false;
        return same(hmac(webhookSecret, body), signature);
    }

    private HttpRequest.Builder request(String path) {
        String basic = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
        return HttpRequest.newBuilder(URI.create(API + path))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Basic " + basic)
                .header("Accept", "application/json");
    }

    static String hmac(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static boolean same(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.strip().toLowerCase().getBytes(StandardCharsets.UTF_8));
    }
}
