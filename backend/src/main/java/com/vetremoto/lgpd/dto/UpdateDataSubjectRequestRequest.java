package com.vetremoto.lgpd.dto;

import com.vetremoto.lgpd.domain.DataSubjectRequest;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateDataSubjectRequestRequest(
        @NotNull DataSubjectRequest.DsrStatus status,
        @Size(max = 2000) String resolutionNotes
) {
}
