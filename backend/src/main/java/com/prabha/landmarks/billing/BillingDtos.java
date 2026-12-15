/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public final class BillingDtos {

    private BillingDtos() {}

    public record PlanDto(Long id, String name, String tagline, Plan.Tier tier, int priceRupees, int durationDays,
                          int maxListings, List<String> features, boolean popular, boolean active, int sortOrder) {
        static PlanDto of(Plan p) {
            List<String> f = p.getFeatures() == null ? List.of()
                    : Arrays.stream(p.getFeatures().split("\\R")).map(String::strip).filter(s -> !s.isEmpty()).toList();
            return new PlanDto(p.getId(), p.getName(), p.getTagline(), p.getTier(), p.getPriceRupees(), p.getDurationDays(),
                    p.getMaxListings(), f, p.isPopular(), p.isActive(), p.getSortOrder());
        }
    }

    public record PlanRequest(
            @NotBlank @Size(max = 60) String name,
            @Size(max = 160) String tagline,
            @NotNull Plan.Tier tier,
            @Min(1) @Max(10_000_000) int priceRupees,
            @Min(1) @Max(3650) int durationDays,
            @Min(1) @Max(1000) int maxListings,
            @Size(max = 30) List<@Size(max = 120) String> features,
            boolean popular,
            boolean active,
            @Min(0) @Max(1000) int sortOrder) {}

    public record PlansResponse(List<PlanDto> plans, boolean paymentsReady) {}

    public record SubscriptionDto(Long id, Long planId, String planName, Plan.Tier tier, long amountRupees, int maxListings,
                                  int durationDays, Subscription.Status status, String orderId, String paymentId, String method,
                                  Instant startsAt, Instant endsAt, Instant paidAt, Instant createdAt) {
        static SubscriptionDto of(Subscription s) {
            return new SubscriptionDto(s.getId(), s.getPlanId(), s.getPlanName(), s.getTier(), s.getAmountPaise() / 100,
                    s.getMaxListings(), s.getDurationDays(), s.getStatus(), s.getOrderId(), s.getPaymentId(), s.getMethod(),
                    s.getStartsAt(), s.getEndsAt(), s.getPaidAt(), s.getCreatedAt());
        }
    }

    public record MySubscription(SubscriptionDto active, long listingsUsed, List<SubscriptionDto> history) {}

    public record CheckoutRequest(@NotNull Long planId) {}

    public record Checkout(Long subscriptionId, String orderId, long amountPaise, String currency, String keyId,
                           String planName, String name, String email, String mobile) {}

    public record VerifyRequest(@NotBlank @Size(max = 60) String orderId,
                                @NotBlank @Size(max = 60) String paymentId,
                                @NotBlank @Size(max = 200) String signature) {}

    public record AdminSubscriptionDto(Long id, Long planId, String planName, Plan.Tier tier, long amountRupees, int maxListings,
                                       int durationDays, Subscription.Status status, String orderId, String paymentId, String method,
                                       Instant startsAt, Instant endsAt, Instant paidAt, Instant createdAt,
                                       Long userId, String userName, String userEmail, String userMobile) {}

    public record RevenueSummary(long activeSubscribers, long revenueRupees, long revenueThisMonthRupees, long paidCount) {}

    public record GrantRequest(@NotNull Long userId, @NotNull Long planId) {}
}
