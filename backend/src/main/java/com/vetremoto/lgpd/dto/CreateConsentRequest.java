package com.vetremoto.lgpd.dto;

import com.vetremoto.lgpd.domain.ConsentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateConsentRequest(@NotNull ConsentType consentType, @NotBlank String version) {
}
