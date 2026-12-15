/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import com.prabha.landmarks.audit.AuditService;
import com.prabha.landmarks.billing.BillingDtos.*;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.common.PublicCache;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Super Admin: edit plans, see payments and revenue, give a plan by hand. */
@RestController
@RequestMapping("/api/admin")
public class AdminBillingController {

    private final PlanRepository plans;
    private final SubscriptionRepository subs;
    private final UserRepository users;
    private final BillingService billing;
    private final RazorpayClient razorpay;
    private final AuditService audit;
    private final PublicCache cache;

    public AdminBillingController(PlanRepository plans, SubscriptionRepository subs, UserRepository users, BillingService billing,
                                  RazorpayClient razorpay, AuditService audit, PublicCache cache) {
        this.plans = plans;
        this.subs = subs;
        this.users = users;
        this.billing = billing;
        this.razorpay = razorpay;
        this.audit = audit;
        this.cache = cache;
    }

    public record GatewayStatus(boolean configured, boolean testMode) {}

    @GetMapping("/plans")
    public List<PlanDto> list() {
        return plans.findAllByOrderBySortOrderAscPriceRupeesAsc().stream().map(PlanDto::of).toList();
    }

    @GetMapping("/plans/gateway")
    public GatewayStatus gateway() {
        return new GatewayStatus(razorpay.configured(), razorpay.testMode());
    }

    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PlanDto create(@Valid @RequestBody PlanRequest req) {
        Plan p = apply(new Plan(), req);
        plans.save(p);
        audit.log("PLAN_CREATED", "PLAN", p.getId(), p.getName() + " · ₹" + p.getPriceRupees());
        return PlanDto.of(p);
    }

    @PutMapping("/plans/{id}")
    @Transactional
    public PlanDto update(@PathVariable Long id, @Valid @RequestBody PlanRequest req) {
        Plan p = apply(plans.findById(id).orElseThrow(() -> ApiException.notFound("Plan")), req);
        audit.log("PLAN_UPDATED", "PLAN", p.getId(), p.getName() + " · ₹" + p.getPriceRupees() + (p.isActive() ? "" : " (hidden)"));
        return PlanDto.of(p);
    }

    /** Owners who already bought the plan keep it until it ends; their receipts keep the plan's name and price. */
    @DeleteMapping("/plans/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        Plan p = plans.findById(id).orElseThrow(() -> ApiException.notFound("Plan"));
        plans.delete(p);
        cache.invalidate();
        audit.log("PLAN_DELETED", "PLAN", id, p.getName());
    }

    private Plan apply(Plan p, PlanRequest r) {
        p.setName(r.name().strip());
        p.setTagline(r.tagline() == null || r.tagline().isBlank() ? null : r.tagline().strip());
        p.setTier(r.tier());
        p.setPriceRupees(r.priceRupees());
        p.setDurationDays(r.durationDays());
        p.setMaxListings(r.maxListings());
        p.setFeatures(r.features() == null ? null : r.features().stream().map(String::strip).filter(s -> !s.isEmpty())
                .collect(Collectors.joining("\n")));
        p.setPopular(r.popular());
        p.setActive(r.active());
        p.setSortOrder(r.sortOrder());
        cache.invalidate();
        return p;
    }

    @GetMapping("/subscriptions")
    @Transactional(readOnly = true)
    public PageResponse<AdminSubscriptionDto> payments(@RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "25") int size,
                                                       @RequestParam(defaultValue = "false") boolean all) {
        var statuses = all ? EnumSet.allOf(Subscription.Status.class) : EnumSet.of(Subscription.Status.ACTIVE, Subscription.Status.EXPIRED);
        Page<Subscription> rows = subs.findByStatusInOrderByCreatedAtDesc(statuses,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
        Map<Long, User> owners = users.findAllById(rows.stream().map(Subscription::getUserId).distinct().toList())
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return PageResponse.of(rows, s -> {
            User u = owners.get(s.getUserId());
            return new AdminSubscriptionDto(s.getId(), s.getPlanId(), s.getPlanName(), s.getTier(), s.getAmountPaise() / 100,
                    s.getMaxListings(), s.getDurationDays(), s.getStatus(), s.getOrderId(), s.getPaymentId(), s.getMethod(),
                    s.getStartsAt(), s.getEndsAt(), s.getPaidAt(), s.getCreatedAt(), s.getUserId(),
                    u == null ? "Deleted customer" : u.getFullName(), u == null ? null : u.getEmail(), u == null ? null : u.getMobile());
        });
    }

    @GetMapping("/subscriptions/summary")
    public RevenueSummary summary() {
        return billing.summary();
    }

    @PostMapping("/subscriptions/grant")
    public SubscriptionDto grant(@Valid @RequestBody GrantRequest req) {
        return billing.grant(req.userId(), req.planId());
    }
}
