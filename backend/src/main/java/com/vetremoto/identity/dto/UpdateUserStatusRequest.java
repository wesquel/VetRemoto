package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.User;
import jakarta.validation.constraints.NotNull;

/** Payload de PATCH /api/v1/users/{id}/status — ativar/suspender/inativar. */
public record UpdateUserStatusRequest(

        @NotNull(message = "Status e obrigatorio")
        User.UserStatus status
) {
}
