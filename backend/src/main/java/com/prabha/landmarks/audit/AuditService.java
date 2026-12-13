/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.audit;

import com.prabha.landmarks.common.PageResponse;
import com.prabha.landmarks.common.RequestUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class AuditService {


    public record AuditDto(Long id, Long actorId, String actorName, String action, String entityType,
                           String entityId, String details, String ip, Instant createdAt) {
        static AuditDto of(AuditLog a) {
            return new AuditDto(a.getId(), a.getActorId(), a.getActorName(), a.getAction(), a.getEntityType(),
                    a.getEntityId(), a.getDetails(), a.getIp(), a.getCreatedAt());
        }
    }

    private final AuditLogRepository repo;

    public AuditService(AuditLogRepository repo) {
        this.repo = repo;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String action, String entityType, Object entityId, String details) {
        AuditLog a = new AuditLog();
        if (SecurityContextHolder.getContext().getAuthentication() != null
                && SecurityContextHolder.getContext().getAuthentication().getPrincipal() instanceof Jwt jwt) {
            a.setActorId(Long.valueOf(jwt.getSubject()));
            a.setActorName(jwt.getClaimAsString("name"));
        }
        a.setAction(action);
        a.setEntityType(entityType);
        a.setEntityId(entityId == null ? null : String.valueOf(entityId));
        a.setDetails(RequestUtils.truncate(details, 2000));
        a.setIp(RequestUtils.currentIp());
        repo.save(a);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logAs(Long actorId, String actorName, String action, String details) {
        AuditLog a = new AuditLog();
        a.setActorId(actorId);
        a.setActorName(actorName);
        a.setAction(action);
        a.setEntityType("USER");
        a.setEntityId(actorId == null ? null : String.valueOf(actorId));
        a.setDetails(details);
        a.setIp(RequestUtils.currentIp());
        repo.save(a);
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditDto> page(int page, int size) {
        return PageResponse.of(repo.findAll(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), AuditDto::of);
    }

    @Transactional(readOnly = true)
    public List<AuditDto> recent(int n) {
        return repo.findAll(PageRequest.of(0, n, Sort.by(Sort.Direction.DESC, "createdAt"))).map(AuditDto::of).getContent();
    }
}
