package com.vetremoto.audit.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * MVP: geracao sempre sincrona (sem fila/Lambda) — {@code status} vem sempre
 * {@code ready} com {@code fileUrl} ja preenchida na propria resposta do POST.
 */
public record AuditExportResponse(UUID id, String status, String fileUrl, OffsetDateTime expiresAt) {
}
