/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import com.prabha.landmarks.auth.JwtService;
import com.prabha.landmarks.billing.BillingDtos.*;
import com.prabha.landmarks.common.PublicCache;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Plans for the website, the owner's own plan and checkout, and Razorpay's webhook. */
@RestController
public class BillingController {

    private final PlanRepository plans;
    private final BillingService billing;
    private final RazorpayClient razorpay;
    private final PublicCache cache;

    public BillingController(PlanRepository plans, BillingService billing, RazorpayClient razorpay, PublicCache cache) {
        this.plans = plans;
        this.billing = billing;
        this.razorpay = razorpay;
        this.cache = cache;
    }

    @GetMapping("/api/public/plans")
    public PlansResponse plans() {
        return new PlansResponse(cache.get("plans", () -> plans.findByActiveTrueOrderBySortOrderAscPriceRupeesAsc()
                .stream().map(PlanDto::of).toList()), razorpay.configured());
    }

    @GetMapping("/api/me/subscription")
    public MySubscription mine(@AuthenticationPrincipal Jwt jwt) {
        return billing.mine(JwtService.userId(jwt));
    }

    @PostMapping("/api/me/subscription/checkout")
    public Checkout checkout(@Valid @RequestBody CheckoutRequest req, @AuthenticationPrincipal Jwt jwt) {
        return billing.checkout(JwtService.userId(jwt), req.planId());
    }

    @PostMapping("/api/me/subscription/verify")
    public SubscriptionDto verify(@Valid @RequestBody VerifyRequest req, @AuthenticationPrincipal Jwt jwt) {
        return billing.verify(JwtService.userId(jwt), req);
    }

    /** Razorpay Dashboard -> Webhooks: https://prabhalandmarks.com/api/public/razorpay/webhook, events payment.captured and order.paid. */
    @PostMapping("/api/public/razorpay/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String body,
                                        @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        billing.webhook(body, signature);
        return ResponseEntity.ok().build();
    }
}
