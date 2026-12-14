/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("delete from Enquiry e where e.user.id = :userId")
    int deleteByUserId(@org.springframework.data.repository.query.Param("userId") Long userId);

    Optional<Enquiry> findByUserIdAndPropertyIdAndType(Long userId, Long propertyId, Enquiry.Type type);

    @EntityGraph(attributePaths = "property")
    List<Enquiry> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByStatus(Enquiry.Status status);

    long countByCreatedAtAfter(Instant after);

    @EntityGraph(attributePaths = "property")
    @Query("""
            select e from Enquiry e left join e.property p
            where (:status is null or e.status = :status)
              and (:type is null or e.type = :type)
              and (lower(e.name) like lower(concat('%', :q, '%'))
                   or lower(e.email) like lower(concat('%', :q, '%'))
                   or e.mobile like concat('%', :q, '%')
                   or lower(coalesce(p.code, '')) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.title, '')) like lower(concat('%', :q, '%')))
            """)
    Page<Enquiry> search(@Param("status") Enquiry.Status status, @Param("type") Enquiry.Type type,
                         @Param("q") String q, Pageable pageable);

    @Query("select e.createdAt from Enquiry e where e.createdAt >= :after")
    List<Instant> createdSince(@Param("after") Instant after);

    interface UserCount {
        Long getUserId();
        long getTotal();
    }

    @Query("select e.user.id as userId, count(e) as total from Enquiry e where e.user.id in :ids group by e.user.id")
    List<UserCount> countByUsers(@Param("ids") Collection<Long> ids);
}
