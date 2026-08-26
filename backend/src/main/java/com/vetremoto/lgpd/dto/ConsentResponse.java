package com.vetremoto.lgpd.dto;

import com.vetremoto.lgpd.domain.Consent;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ConsentResponse(UUID id, String consentType, String version, OffsetDateTime acceptedAt) {
    public static ConsentResponse from(Consent c) {
        return new ConsentResponse(c.getId(), c.getConsentType().name(), c.getVersion(), c.getAcceptedAt());
    }
}
