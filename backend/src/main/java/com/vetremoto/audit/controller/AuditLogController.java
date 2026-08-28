package com.vetremoto.audit.controller;

import com.vetremoto.audit.domain.AuditAction;
import com.vetremoto.audit.dto.AuditExportResponse;
import com.vetremoto.audit.dto.AuditLogCursorPage;
import com.vetremoto.audit.dto.AuditLogDetailResponse;
import com.vetremoto.audit.dto.CreateAuditExportRequest;
import com.vetremoto.audit.service.AuditQueryService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Auditoria (leitura) — roadmap 4F / {@code vetremoto-api-auditoria.yaml}. */
@RestController
@RequestMapping("/api/v1/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('auditor','platform_admin')")
@Tag(name = "AuditLogs", description = "Log imutavel de auditoria")
public class AuditLogController {

    private final AuditQueryService auditQueryService;

    @GetMapping
    @Operation(summary = "Listar eventos de auditoria (paginacao por cursor)")
    public ResponseEntity<AuditLogCursorPage> list(
            @RequestParam(required = false) UUID tenantId,
            @RequestParam(required = false) UUID actorId,
            @RequestParam(required = false) AuditAction action,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) UUID resourceId,
            @RequestParam(required = false) OffsetDateTime dateFrom,
            @RequestParam(required = false) OffsetDateTime dateTo,
            @RequestParam(required = false) String cursor) {
        return ResponseEntity.ok(auditQueryService.findPage(
                tenantId, actorId, action, resourceType, resourceId, dateFrom, dateTo, cursor));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhar evento (diff before/after)")
    public ResponseEntity<ApiResponse<AuditLogDetailResponse>> getById(@PathVariable UUID id) {
        var log = auditQueryService.getById(id);
        String actorEmail = auditQueryService.resolveActorEmail(log.getActorId());
        return ResponseEntity.ok(ApiResponse.ok(AuditLogDetailResponse.from(log, actorEmail)));
    }

    @PostMapping("/exports")
    @Operation(summary = "Solicitar exportacao de eventos filtrados (CSV, assincrono)")
    public ResponseEntity<ApiResponse<AuditExportResponse>> export(
            @Valid @RequestBody CreateAuditExportRequest request, @AuthenticationPrincipal Jwt jwt) {
        var response = auditQueryService.requestExport(request, UUID.fromString(jwt.getSubject()));
        return ResponseEntity.status(202).body(ApiResponse.ok(response));
    }

    @GetMapping("/exports/{id}")
    @Operation(summary = "Consultar status de uma exportacao (polling)")
    public ResponseEntity<ApiResponse<AuditExportResponse>> getExportStatus(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(auditQueryService.getExportStatus(id)));
    }
}
