package com.vetremoto.audit.service;

import com.vetremoto.audit.domain.AuditExport;
import com.vetremoto.audit.domain.AuditLog;
import com.vetremoto.audit.dto.CreateAuditExportRequest;
import com.vetremoto.audit.repository.AuditExportRepository;
import com.vetremoto.audit.repository.AuditLogRepository;
import com.vetremoto.shared.integration.FileStorageService;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Processa exportacoes de auditoria em background. Bean separado de
 * {@link AuditQueryService} de proposito — {@code @Async} nao funciona em
 * auto-invocacao (chamar {@code this.metodo()} dentro da mesma classe ignora o
 * proxy do Spring). {@link #doProcess} nao e {@code @Transactional}: tambem seria
 * auto-invocado a partir de {@link #process} e ficaria inerte; a correcao vem de
 * cada chamada de repositorio ter sua propria transacao implicita, todas dentro
 * do escopo global setado por {@link TenantContext#runAsGlobalSystem} — mesmo
 * padrao ja usado pelos jobs {@code @Scheduled} de {@code UsageService}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditExportWorker {

    private static final int MAX_EXPORT_ROWS = 5000;

    private final AuditExportRepository auditExportRepository;
    private final AuditLogRepository auditLogRepository;
    private final FileStorageService fileStorageService;

    @Async
    public void process(UUID exportId, CreateAuditExportRequest request) {
        TenantContext.runAsGlobalSystem(() -> doProcess(exportId, request));
    }

    private void doProcess(UUID exportId, CreateAuditExportRequest request) {
        AuditExport export = auditExportRepository.findById(exportId).orElse(null);
        if (export == null) {
            log.warn("AuditExport {} desapareceu antes do processamento", exportId);
            return;
        }

        export.setStatus("processing");
        auditExportRepository.save(export);

        try {
            Specification<AuditLog> spec = AuditQueryService.buildSpecification(
                    request.tenantId(), request.actorId(), request.action(), request.resourceType(),
                    null, request.dateFrom(), request.dateTo(), null, null);
            List<AuditLog> logs = auditLogRepository.findAll(spec, PageRequest.of(0, MAX_EXPORT_ROWS)).getContent();

            StringBuilder csv = new StringBuilder("id,tenant_id,actor_id,action,resource_type,resource_id,created_at\n");
            for (AuditLog auditLog : logs) {
                csv.append(auditLog.getId()).append(',')
                        .append(auditLog.getTenantId()).append(',')
                        .append(auditLog.getActorId()).append(',')
                        .append(auditLog.getAction()).append(',')
                        .append(auditLog.getResourceType()).append(',')
                        .append(auditLog.getResourceId()).append(',')
                        .append(auditLog.getCreatedAt())
                        .append('\n');
            }

            UUID storageTenant = request.tenantId() != null
                    ? request.tenantId()
                    : UUID.fromString("00000000-0000-0000-0000-000000000000");
            String key = fileStorageService.store(storageTenant, "audit_export", exportId,
                    "audit-export-" + exportId + ".csv", csv.toString().getBytes(StandardCharsets.UTF_8));
            String url = fileStorageService.generateSignedUrl(key);

            export.setStatus("ready");
            export.setFileUrl(url);
            export.setCompletedAt(OffsetDateTime.now());
            export.setExpiresAt(OffsetDateTime.now().plusMinutes(15));
        } catch (Exception e) {
            log.error("Falha ao gerar export de auditoria {}", exportId, e);
            export.setStatus("failed");
            export.setErrorMessage("Falha ao gerar o export. Tente novamente.");
        }

        auditExportRepository.save(export);
    }
}
