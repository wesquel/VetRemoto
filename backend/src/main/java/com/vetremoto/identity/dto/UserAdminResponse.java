package com.vetremoto.identity.dto;

import com.vetremoto.identity.domain.User;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Resposta administrativa de usuario — visao de gestao (nao {@code UserProfileDto}, que e do proprio ator). */
public record UserAdminResponse(
        UUID id,
        String fullName,
        String email,
        String phone,
        User.UserStatus status,
        List<String> roles,
        boolean mfaEnabled,
        OffsetDateTime lastLoginAt,
        OffsetDateTime createdAt
) {

    public static UserAdminResponse from(User user, List<String> roles) {
        return new UserAdminResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getStatus(),
                roles,
                user.isMfaEnabled(),
                user.getLastLoginAt(),
                user.getCreatedAt()
        );
    }
}
