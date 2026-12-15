/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.billing.BillingDtos.*;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PublicCache;
import com.prabha.landmarks.notification.NotificationService;
import com.prabha.landmarks.property.Enums;
import com.prabha.landmarks.property.PropertyRepository;
import com.prabha.landmarks.user.Role;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Owner plans: checkout with Razorpay, activation, renewals, expiry and listing limits. */
@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);
    private static final Set<Enums.Availability> CLOSED = EnumSet.of(Enums.Availability.SOLD, Enums.Availability.RENTED);

    private final PlanRepository plans;
    private final SubscriptionRepository subs;
    private final UserRepository users;
    private final PropertyRepository properties;
    private final RazorpayClient razorpay;
    private final NotificationService notifications;
    private final AuditService audit;
    private final PublicCache cache;
    private final JsonMapper json;

    public BillingService(PlanRepository plans, SubscriptionRepository subs, UserRepository users, PropertyRepository properties,
                          RazorpayClient razorpay, NotificationService notifications, AuditService audit, PublicCache cache,
                          JsonMapper json) {
        this.plans = plans;
        this.subs = subs;
        this.users = users;
        this.properties = properties;
        this.razorpay = razorpay;
        this.notifications = notifications;
        this.audit = audit;
        this.cache = cache;
        this.json = json;
    }

    // ------------------------------------------------------------------ reads

    @Transactional(readOnly = true)
    public Optional<Subscription> current(Long userId) {
        // with several running plans (an upgrade bought mid-way), the biggest one counts
        Instant now = Instant.now();
        return subs.findByUserIdAndStatusAndStartsAtLessThanEqualAndEndsAtAfter(userId, Subscription.Status.ACTIVE, now, now)
                .stream()
                .max(java.util.Comparator.comparingInt(Subscription::getMaxListings).thenComparing(Subscription::getEndsAt));
    }

    @Transactional(readOnly = true)
    public long listingsUsed(Long userId) {
        return properties.countOwnerListings(userId, Enums.ListingStatus.UNPUBLISHED, CLOSED);
    }

    @Transactional(readOnly = true)
    public MySubscription mine(Long userId) {
        List<SubscriptionDto> history = subs.findByUserIdAndStatusInOrderByCreatedAtDesc(userId,
                EnumSet.of(Subscription.Status.ACTIVE, Subscription.Status.EXPIRED)).stream().map(SubscriptionDto::of).toList();
        return new MySubscription(current(userId).map(SubscriptionDto::of).orElse(null), listingsUsed(userId), history);
    }

    /** Throws unless the owner has a running plan with room for another listing. */
    @Transactional(readOnly = true)
    public Subscription requirePlan(Long userId, boolean newListing) {
        Subscription s = current(userId).orElseThrow(() -> new ApiException(HttpStatus.PAYMENT_REQUIRED, "PLAN_REQUIRED",
                "Choose a plan to list your property"));
        if (newListing && listingsUsed(userId) >= s.getMaxListings()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "PLAN_LIMIT", "Your " + s.getPlanName() + " plan allows "
                    + s.getMaxListings() + " listing" + (s.getMaxListings() == 1 ? "" : "s")
                    + ". Upgrade your plan or mark a property as sold or rented out.");
        }
        return s;
    }

    // ------------------------------------------------------------------ checkout

    @Transactional
    public Checkout checkout(Long userId, Long planId) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Account"));
        Plan plan = plans.findById(planId).filter(Plan::isActive)
                .orElseThrow(() -> ApiException.badRequest("PLAN_UNAVAILABLE", "This plan is no longer available"));
        if (!razorpay.configured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENTS_NOT_CONFIGURED",
                    "Online payment is being set up. Please call us to activate your plan.");
        }
        Subscription s = new Subscription();
        s.setUserId(userId);
        copyPlan(s, plan);
        s.setAmountPaise(plan.getPriceRupees() * 100L);
        s.setStatus(Subscription.Status.PENDING);
        s = subs.save(s);
        try {
            s.setOrderId(razorpay.createOrder(s.getAmountPaise(), "sub_" + s.getId(), Map.of(
                    "subscription_id", String.valueOf(s.getId()), "user_id", String.valueOf(userId), "plan", plan.getName())));
        } catch (Exception e) {
            log.error("Razorpay order for subscription {} failed: {}", s.getId(), e.getMessage());
            s.setStatus(Subscription.Status.FAILED);
            s.setNote("Order could not be created");
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_GATEWAY_ERROR",
                    "We couldn't start the payment. Please try again in a minute.");
        }
        return new Checkout(s.getId(), s.getOrderId(), s.getAmountPaise(), "INR", razorpay.keyId(), plan.getName(),
                u.getFullName(), u.getEmail(), u.getMobile());
    }

    /** Called by the website after Razorpay Checkout succeeds. */
    @Transactional
    public SubscriptionDto verify(Long userId, VerifyRequest req) {
        Subscription s = subs.findByOrderId(req.orderId()).orElseThrow(() -> ApiException.notFound("Payment"));
        if (!s.getUserId().equals(userId)) throw ApiException.notFound("Payment");
        if (!razorpay.validPayment(req.orderId(), req.paymentId(), req.signature())) {
            audit.log("PAYMENT_REJECTED", "SUBSCRIPTION", s.getId(), "Signature mismatch for " + req.paymentId());
            throw ApiException.badRequest("PAYMENT_NOT_VERIFIED",
                    "We couldn't confirm this payment. If money was deducted, it is refunded automatically, or call us.");
        }
        return SubscriptionDto.of(activate(s, req.paymentId(), razorpay.paymentMethod(req.paymentId())));
    }

    /** Razorpay server-to-server notice; activates the plan even if the customer closed the page too early. */
    @Transactional
    @SuppressWarnings("unchecked")
    public void webhook(String body, String signature) {
        if (!razorpay.validWebhook(body, signature)) {
            throw ApiException.badRequest("BAD_SIGNATURE", "Invalid webhook signature");
        }
        Map<String, Object> event = json.readValue(body, Map.class);
        String type = String.valueOf(event.get("event"));
        if (!type.equals("payment.captured") && !type.equals("order.paid")) return;
        Map<String, Object> payload = (Map<String, Object>) event.getOrDefault("payload", Map.of());
        Map<String, Object> payment = entity(payload, "payment");
        String orderId = payment.get("order_id") != null ? payment.get("order_id").toString()
                : String.valueOf(entity(payload, "order").get("id"));
        subs.findByOrderId(orderId).ifPresentOrElse(
                s -> activate(s, str(payment.get("id")), str(payment.get("method"))),
                () -> log.info("Razorpay {} for unknown order {}", type, orderId));
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> entity(Map<String, Object> payload, String key) {
        Object wrap = payload.get(key);
        if (!(wrap instanceof Map<?, ?> m)) return Map.of();
        Object e = m.get("entity");
        return e instanceof Map<?, ?> ? (Map<String, Object>) e : Map.of();
    }

    private static String str(Object o) {
        return o == null ? null : o.toString();
    }

    /** Starts the plan once. */
    private Subscription activate(Subscription s, String paymentId, String method) {
        if (s.getStatus() == Subscription.Status.ACTIVE || s.getStatus() == Subscription.Status.EXPIRED) return s;
        Instant now = Instant.now();
        // renewing the same plan adds time after it; a different plan (an upgrade) starts at once
        Instant start = s.getPlanId() == null ? now
                : subs.findFirstByUserIdAndPlanIdAndStatusAndEndsAtAfterOrderByEndsAtDesc(s.getUserId(), s.getPlanId(), Subscription.Status.ACTIVE, now)
                .map(Subscription::getEndsAt).filter(e -> e.isAfter(now)).orElse(now);
        s.setStatus(Subscription.Status.ACTIVE);
        s.setPaymentId(paymentId);
        if (method != null) s.setMethod(method);
        s.setPaidAt(now);
        s.setStartsAt(start);
        s.setEndsAt(start.plus(Duration.ofDays(s.getDurationDays())));
        s.setNote(null);
        subs.save(s);
        int resumed = properties.resumeOwnerListings(s.getUserId(), Enums.ListingStatus.PUBLISHED);
        if (resumed > 0) cache.invalidate();
        audit.log("PLAN_PURCHASED", "SUBSCRIPTION", s.getId(), s.getPlanName() + " · ₹" + s.getAmountPaise() / 100
                + (paymentId == null ? "" : " · " + paymentId) + (resumed > 0 ? " · " + resumed + " listing(s) back online" : ""));
        users.findById(s.getUserId()).ifPresent(u -> notifications.sendPlanEmail(u, s, true));
        return s;
    }

    // ------------------------------------------------------------------ admin

    /** Gives a plan without online payment, e.g. after a cash or bank transfer. */
    @Transactional
    public SubscriptionDto grant(Long userId, Long planId) {
        User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("Customer"));
        if (u.getRole() != Role.USER) throw ApiException.badRequest("NOT_A_CUSTOMER", "Plans are for customer accounts");
        Plan plan = plans.findById(planId).orElseThrow(() -> ApiException.notFound("Plan"));
        Subscription s = new Subscription();
        s.setUserId(userId);
        copyPlan(s, plan);
        s.setAmountPaise(0);
        s.setMethod("MANUAL");
        s.setNote("Given by the admin");
        s = subs.save(s);
        return SubscriptionDto.of(activate(s, null, "MANUAL"));
    }

    @Transactional(readOnly = true)
    public RevenueSummary summary() {
        Instant now = Instant.now();
        Instant monthStart = LocalDate.now(ZoneId.of("Asia/Kolkata")).withDayOfMonth(1).atStartOfDay(ZoneId.of("Asia/Kolkata")).toInstant();
        return new RevenueSummary(subs.activeSubscribers(now), subs.revenuePaiseSince(Instant.EPOCH) / 100,
                subs.revenuePaiseSince(monthStart) / 100, subs.paidCount());
    }

    private static void copyPlan(Subscription s, Plan p) {
        s.setPlanId(p.getId());
        s.setPlanName(p.getName());
        s.setTier(p.getTier());
        s.setMaxListings(p.getMaxListings());
        s.setDurationDays(p.getDurationDays());
    }

    // ------------------------------------------------------------------ expiry

    /** Hourly: ends plans that ran out, takes those owners' listings off the website, and drops abandoned checkouts. */
    @Scheduled(cron = "0 5 * * * *")
    @Transactional
    public void expire() {
        Instant now = Instant.now();
        Set<Long> owners = new HashSet<>();
        for (Subscription s : subs.findByStatusAndEndsAtBefore(Subscription.Status.ACTIVE, now)) {
            s.setStatus(Subscription.Status.EXPIRED);
            owners.add(s.getUserId());
        }
        for (Long uid : owners) {
            if (current(uid).isPresent()) continue; // renewed
            int paused = properties.pauseOwnerListings(uid, Enums.ListingStatus.PUBLISHED, Enums.ListingStatus.UNPUBLISHED);
            if (paused > 0) cache.invalidate();
            audit.log("PLAN_EXPIRED", "USER", uid, paused + " listing(s) taken off the website");
            subs.findByUserIdAndStatusInOrderByCreatedAtDesc(uid, EnumSet.of(Subscription.Status.EXPIRED)).stream().findFirst()
                    .ifPresent(last -> users.findById(uid).ifPresent(u -> notifications.sendPlanEmail(u, last, false)));
        }
        for (Subscription s : subs.findByStatusAndCreatedAtBefore(Subscription.Status.PENDING, now.minus(Duration.ofDays(1)))) {
            s.setStatus(Subscription.Status.FAILED);
            s.setNote("Payment not completed");
        }
    }
}
