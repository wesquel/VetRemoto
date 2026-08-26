package com.vetremoto.lgpd.dto;

import com.vetremoto.lgpd.domain.DsrRequestType;
import jakarta.validation.constraints.NotNull;

public record CreateDataSubjectRequestRequest(@NotNull DsrRequestType requestType) {
}
