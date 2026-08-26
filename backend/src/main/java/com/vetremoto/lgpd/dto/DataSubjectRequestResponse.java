package com.vetremoto.lgpd.dto;

import com.vetremoto.lgpd.domain.DataSubjectRequest;

import java.time.OffsetDateTime;
import java.util.UUID;

public record DataSubjectRequestResponse(
        UUID id, String requestType, String status,
        OffsetDateTime slaDueAt, OffsetDateTime resolvedAt, OffsetDateTime createdAt
) {
    public static DataSubjectRequestResponse from(DataSubjectRequest r) {
        return new DataSubjectRequestResponse(r.getId(), r.getRequestType().name(), r.getStatus().name(),
                r.getSlaDueAt(), r.getResolvedAt(), r.getCreatedAt());
    }
}
