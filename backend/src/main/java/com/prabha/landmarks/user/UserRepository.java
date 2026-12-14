/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByMobile(String mobile);

    Optional<User> findByEmailIgnoreCase(String email);

    long countByRole(Role role);

    /** Customers who can receive marketing emails. */
    @Query("""
            select u from User u
            where u.role = com.prabha.landmarks.user.Role.USER and u.active = true
              and u.marketingOptOut = false and u.email is not null and u.email <> ''
            order by u.id""")
    java.util.List<User> marketingAudience();

    java.util.List<User> findByRole(Role role, org.springframework.data.domain.Sort sort);

    @Query("""
            select u from User u
            where u.role = :role
              and (lower(u.fullName) like lower(concat('%', :q, '%'))
                   or lower(u.email) like lower(concat('%', :q, '%'))
                   or coalesce(u.mobile, '') like concat('%', :q, '%'))
            """)
    Page<User> search(@Param("role") Role role, @Param("q") String q, Pageable pageable);
}
