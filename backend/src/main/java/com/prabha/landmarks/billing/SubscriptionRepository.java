/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.billing;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    Optional<Subscription> findByOrderId(String orderId);

    /** The plan that is running now (the one ending last, when renewals are stacked). */
    Optional<Subscription> findFirstByUserIdAndStatusAndStartsAtLessThanEqualAndEndsAtAfterOrderByEndsAtDesc(
            Long userId, Subscription.Status status, Instant startedBefore, Instant endsAfter);

    /** The latest end date of the owner's paid time, including renewals that start later. */
    Optional<Subscription> findFirstByUserIdAndStatusAndEndsAtAfterOrderByEndsAtDesc(Long userId, Subscription.Status status, Instant after);

    List<Subscription> findByUserIdAndStatusInOrderByCreatedAtDesc(Long userId, Collection<Subscription.Status> statuses);

    List<Subscription> findByStatusAndEndsAtBefore(Subscription.Status status, Instant before);

    List<Subscription> findByStatusAndCreatedAtBefore(Subscription.Status status, Instant before);

    Page<Subscription> findByStatusInOrderByCreatedAtDesc(Collection<Subscription.Status> statuses, Pageable pageable);

    @Query("select coalesce(sum(s.amountPaise), 0) from Subscription s where s.paidAt is not null and s.paidAt >= :from")
    long revenuePaiseSince(@Param("from") Instant from);

    @Query("select count(s) from Subscription s where s.paidAt is not null and s.amountPaise > 0")
    long paidCount();

    @Query("select count(distinct s.userId) from Subscription s where s.status = com.prabha.landmarks.billing.Subscription.Status.ACTIVE and s.endsAt > :now")
    long activeSubscribers(@Param("now") Instant now);
}
