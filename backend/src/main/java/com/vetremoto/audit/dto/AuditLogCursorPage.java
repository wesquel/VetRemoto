package com.vetremoto.audit.dto;

import java.util.List;

public record AuditLogCursorPage(List<AuditLogSummary> data, String nextCursor) {
}
