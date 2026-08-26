package com.vetremoto.audit.service;

import com.vetremoto.audit.domain.AuditAction;
import com.vetremoto.audit.domain.AuditLog;
import com.vetremoto.audit.dto.AuditLogCursorPage;
import com.vetremoto.audit.dto.AuditLogSummary;
import com.vetremoto.audit.dto.CreateAuditExportRequest;
import com.vetremoto.audit.repository.AuditLogRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.FileStorageService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

/**
 * Filtros de {@code GET /audit-logs} sao montados como {@link Specification}
 * (ver comentario em {@code AuditLogRepository}) — nunca como uma unica query JPQL
 * com {@code (:param IS NULL OR ...)}, que quebra no driver Postgres para
 * parametros nulos sem contexto de tipo (enum nativo, timestamp, etc.).
 */
@Service
@RequiredArgsConstructor
public class AuditQueryService {

    private static final int DEFAULT_PAGE_SIZE = 50;

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public AuditLogCursorPage findPage(UUID tenantId, UUID actorId, AuditAction action, String resourceType,
                                        UUID resourceId, OffsetDateTime dateFrom, OffsetDateTime dateTo,
                                        String cursor) {
        OffsetDateTime cursorCreatedAt = null;
        UUID cursorId = null;
        if (cursor != null && !cursor.isBlank()) {
            String[] parts = decodeCursor(cursor);
            cursorCreatedAt = OffsetDateTime.parse(parts[0]);
            cursorId = UUID.fromString(parts[1]);
        }

        Specification<AuditLog> spec = buildSpecification(
                tenantId, actorId, action, resourceType, resourceId, dateFrom, dateTo, cursorCreatedAt, cursorId);

        List<AuditLog> logs = auditLogRepository.findAll(spec, PageRequest.of(0, DEFAULT_PAGE_SIZE)).getContent();

        List<AuditLogSummary> summaries = logs.stream()
                .map(log -> AuditLogSummary.from(log, resolveActorEmail(log.getActorId())))
                .toList();

        String nextCursor = logs.size() == DEFAULT_PAGE_SIZE
                ? encodeCursor(logs.get(logs.size() - 1))
                : null;

        return new AuditLogCursorPage(summaries, nextCursor);
    }

    @Transactional(readOnly = true)
    public AuditLog getById(UUID id) {
        return auditLogRepository.findByIdOnly(id)
                .orElseThrow(() -> new ResourceNotFoundException("AuditLog", id));
    }

    public String resolveActorEmail(UUID actorId) {
        return userRepository.findById(actorId).map(u -> u.getEmail()).orElse(null);
    }

    /** MVP sincrono: gera o CSV na hora e retorna a URL ja pronta (sem fila/Lambda). */
    @Transactional(readOnly = true)
    public String generateCsvExport(CreateAuditExportRequest request) {
        Specification<AuditLog> spec = buildSpecification(request.tenantId(), request.actorId(), request.action(),
                request.resourceType(), null, request.dateFrom(), request.dateTo(), null, null);
        List<AuditLog> logs = auditLogRepository.findAll(spec, PageRequest.of(0, 5000)).getContent();

        StringBuilder csv = new StringBuilder("id,tenant_id,actor_id,action,resource_type,resource_id,created_at\n");
        for (AuditLog log : logs) {
            csv.append(log.getId()).append(',')
                    .append(log.getTenantId()).append(',')
                    .append(log.getActorId()).append(',')
                    .append(log.getAction()).append(',')
                    .append(log.getResourceType()).append(',')
                    .append(log.getResourceId()).append(',')
                    .append(log.getCreatedAt())
                    .append('\n');
        }

        UUID exportId = UUID.randomUUID();
        String key = fileStorageService.store(
                request.tenantId() != null ? request.tenantId() : UUID.fromString("00000000-0000-0000-0000-000000000000"),
                "audit_export", exportId, "audit-export-" + exportId + ".csv",
                csv.toString().getBytes(StandardCharsets.UTF_8));

        return fileStorageService.generateSignedUrl(key);
    }

    private Specification<AuditLog> buildSpecification(UUID tenantId, UUID actorId, AuditAction action,
                                                         String resourceType, UUID resourceId,
                                                         OffsetDateTime dateFrom, OffsetDateTime dateTo,
                                                         OffsetDateTime cursorCreatedAt, UUID cursorId) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (tenantId != null) predicates.add(cb.equal(root.get("tenantId"), tenantId));
            if (actorId != null) predicates.add(cb.equal(root.get("actorId"), actorId));
            if (action != null) predicates.add(cb.equal(root.get("action"), action));
            if (resourceType != null) predicates.add(cb.equal(root.get("resourceType"), resourceType));
            if (resourceId != null) predicates.add(cb.equal(root.get("resourceId"), resourceId));
            if (dateFrom != null) predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), dateFrom));
            if (dateTo != null) predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), dateTo));
            if (cursorCreatedAt != null) {
                predicates.add(cb.or(
                        cb.lessThan(root.get("createdAt"), cursorCreatedAt),
                        cb.and(cb.equal(root.get("createdAt"), cursorCreatedAt),
                                cb.lessThan(root.get("id"), cursorId))));
            }

            query.orderBy(cb.desc(root.get("createdAt")), cb.desc(root.get("id")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private String encodeCursor(AuditLog last) {
        String raw = last.getCreatedAt() + "|" + last.getId();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private String[] decodeCursor(String cursor) {
        String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
        return raw.split("\\|", 2);
    }
}
