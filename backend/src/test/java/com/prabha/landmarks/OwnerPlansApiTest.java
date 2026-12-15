/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import com.prabha.landmarks.billing.BillingService;
import com.prabha.landmarks.billing.RazorpayClient;
import com.prabha.landmarks.billing.SubscriptionRepository;
import com.prabha.landmarks.property.PropertyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Owner plans: Razorpay checkout (gateway mocked), listing limits, approval, expiry and the Super Admin's plan editor. */
class OwnerPlansApiTest extends IntegrationTest {

    @MockitoBean RazorpayClient razorpay;
    @Autowired SubscriptionRepository subs;
    @Autowired PropertyRepository properties;
    @Autowired BillingService billing;

    /** A 1x1 PNG. */
    private static final byte[] PNG = java.util.Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");

    @BeforeEach
    void gateway() throws Exception {
        when(razorpay.configured()).thenReturn(true);
        when(razorpay.keyId()).thenReturn("rzp_test_key");
        when(razorpay.createOrder(anyLong(), anyString(), anyMap())).thenAnswer(i -> "order_" + UUID.randomUUID().toString().substring(0, 12));
    }

    @Test
    void ownerBuysAPlanListsWithinItsLimitAndListingsPauseWhenItEnds() throws Exception {
        get("/api/public/plans", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentsReady").value(true))
                .andExpect(jsonPath("$.plans[*].name", hasItem("Bronze")))
                .andExpect(jsonPath("$.plans[*].name", hasItem("Gold")));
        String bronze = read(get("/api/public/plans", null), "$.plans[?(@.name=='Bronze')].id").replaceAll("[\\[\\]]", "");

        String owner = newCustomerToken();
        // no plan yet
        post("/api/me/seller/properties", apartment("DRAFT", 1), owner).andExpect(status().isPaymentRequired());

        var co = post("/api/me/subscription/checkout", "{\"planId\":" + bronze + "}", owner).andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaise").value(49900))
                .andExpect(jsonPath("$.keyId").value("rzp_test_key"));
        String order = read(co, "$.orderId");

        // a forged payment is refused
        post("/api/me/subscription/verify", "{\"orderId\":\"%s\",\"paymentId\":\"pay_X\",\"signature\":\"bad\"}".formatted(order), owner)
                .andExpect(status().isBadRequest());
        // someone else's order is not found
        when(razorpay.validPayment(order, "pay_OK", "good")).thenReturn(true);
        post("/api/me/subscription/verify", "{\"orderId\":\"%s\",\"paymentId\":\"pay_OK\",\"signature\":\"good\"}".formatted(order), newCustomerToken())
                .andExpect(status().isNotFound());

        post("/api/me/subscription/verify", "{\"orderId\":\"%s\",\"paymentId\":\"pay_OK\",\"signature\":\"good\"}".formatted(order), owner)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACTIVE"));
        // verifying twice changes nothing
        post("/api/me/subscription/verify", "{\"orderId\":\"%s\",\"paymentId\":\"pay_OK\",\"signature\":\"good\"}".formatted(order), owner)
                .andExpect(status().isOk());
        get("/api/me/subscription", owner).andExpect(jsonPath("$.active.planName").value("Bronze"))
                .andExpect(jsonPath("$.active.maxListings").value(1));

        // Bronze allows one listing; it waits for approval
        var created = post("/api/me/seller/properties", apartment("PUBLISHED", 1), owner).andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewStatus").value("PENDING"))
                .andExpect(jsonPath("$.status").value("DRAFT"));
        String id = read(created, "$.id");
        String code = read(created, "$.code");
        post("/api/me/seller/properties", apartment("DRAFT", 1), owner).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PLAN_LIMIT"));
        get("/api/me/seller/properties/" + id, newCustomerToken()).andExpect(status().isForbidden());

        // photos can be uploaded before paying; a bigger plan bought mid-way starts at once
        String fresh = newCustomerToken();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart("/api/me/seller/uploads")
                        .file(new org.springframework.mock.web.MockMultipartFile("files", "a.png", "image/png", PNG))
                        .header("Authorization", "Bearer " + fresh))
                .andExpect(status().isCreated());
        String silver = read(get("/api/public/plans", null), "$.plans[?(@.name=='Silver')].id").replaceAll("[\\[\\]]", "");
        String up = read(post("/api/me/subscription/checkout", "{\"planId\":" + silver + "}", owner).andExpect(status().isOk()), "$.orderId");
        when(razorpay.validPayment(up, "pay_UP", "ok")).thenReturn(true);
        post("/api/me/subscription/verify", "{\"orderId\":\"%s\",\"paymentId\":\"pay_UP\",\"signature\":\"ok\"}".formatted(up), owner)
                .andExpect(status().isOk());
        get("/api/me/subscription", owner).andExpect(jsonPath("$.active.planName").value("Silver"));
        String second = read(post("/api/me/seller/properties", apartment("DRAFT", 1), owner).andExpect(status().isCreated()), "$.id");
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/me/seller/properties/" + second)
                        .header("Authorization", "Bearer " + owner)).andExpect(status().isNoContent());

        String admin = adminToken();
        get("/api/admin/approvals", admin).andExpect(jsonPath("$[*].property.code", hasItem(code)));
        post("/api/admin/properties/" + id + "/approve", "{\"publish\":true}", admin).andExpect(status().isOk());
        get("/api/public/properties/" + code, null).andExpect(status().isOk());

        // plan runs out: listing leaves the website
        for (String o : new String[] {order, up}) {
            var sub = subs.findByOrderId(o).orElseThrow();
            sub.setStartsAt(Instant.now().minus(40, ChronoUnit.DAYS));
            sub.setEndsAt(Instant.now().minus(1, ChronoUnit.HOURS));
            subs.save(sub);
        }
        billing.expire();
        assertThat(subs.findByOrderId(order).orElseThrow().getStatus().name()).isEqualTo("EXPIRED");
        assertThat(properties.findById(Long.valueOf(id)).orElseThrow().isPausedByPlan()).isTrue();
        get("/api/public/properties/" + code, null).andExpect(status().isNotFound());
        put("/api/me/seller/properties/" + id, apartment("DRAFT", 1), owner).andExpect(status().isPaymentRequired());

        // the admin gives a plan (e.g. paid in cash): the listing comes back
        long ownerId = subs.findByOrderId(order).orElseThrow().getUserId();
        post("/api/admin/subscriptions/grant", "{\"userId\":%d,\"planId\":%s}".formatted(ownerId, bronze), admin)
                .andExpect(status().isOk()).andExpect(jsonPath("$.method").value("MANUAL"));
        get("/api/public/properties/" + code, null).andExpect(status().isOk());
        get("/api/admin/subscriptions", admin).andExpect(jsonPath("$.content[*].paymentId", hasItem("pay_OK")));

        // owners can mark their property sold and remove it
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/me/seller/properties/" + id + "/availability")
                        .header("Authorization", "Bearer " + owner).contentType("application/json").content("{\"availability\":\"SOLD\"}"))
                .andExpect(status().isOk());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/me/seller/properties/" + id)
                        .header("Authorization", "Bearer " + owner))
                .andExpect(status().isNoContent());
    }

    @Test
    void superAdminEditsPlansAndWebhooksNeedTheSecret() throws Exception {
        String admin = adminToken();
        String name = "Platinum " + newMobile().substring(6);
        var p = post("/api/admin/plans", """
                {"name":"%s","tagline":"For developers","tier":"PLATINUM","priceRupees":9999,"durationDays":365,
                 "maxListings":100,"features":["100 listings","Homepage banner"],"popular":false,"active":true,"sortOrder":9}
                """.formatted(name), admin).andExpect(status().isCreated());
        get("/api/public/plans", null).andExpect(jsonPath("$.plans[*].name", hasItem(name)));
        put("/api/admin/plans/" + read(p, "$.id"), """
                {"name":"%s","tier":"PLATINUM","priceRupees":9999,"durationDays":365,"maxListings":100,"features":[],"popular":false,"active":false,"sortOrder":9}
                """.formatted(name), admin).andExpect(status().isOk());
        get("/api/public/plans", null).andExpect(jsonPath("$.plans[*].name", not(hasItem(name))));

        post("/api/admin/plans", "{\"name\":\"Free\",\"tier\":\"BRONZE\",\"priceRupees\":0,\"durationDays\":30,\"maxListings\":1,\"features\":[],\"popular\":false,\"active\":true,\"sortOrder\":0}", admin)
                .andExpect(status().isBadRequest());
        get("/api/admin/plans", newCustomerToken()).andExpect(status().isForbidden());
        get("/api/admin/subscriptions/summary", admin).andExpect(status().isOk());

        post("/api/public/razorpay/webhook", "{\"event\":\"payment.captured\"}", null).andExpect(status().isBadRequest());
    }
}
