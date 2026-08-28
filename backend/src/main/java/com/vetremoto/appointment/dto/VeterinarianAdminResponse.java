package com.vetremoto.appointment.dto;

import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.identity.domain.User;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/** Visao completa de um veterinario para a tela de gestao da prefeitura. */
public record VeterinarianAdminResponse(
        UUID id,
        UUID userId,
        String fullName,
        String email,
        String phone,
        User.UserStatus status,
        String crmv,
        List<String> specialties,
        AvailabilityStatus availabilityStatus,
        OffsetDateTime createdAt
) {

    public static VeterinarianAdminResponse from(Veterinarian vet, User user) {
        return new VeterinarianAdminResponse(
                vet.getId(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getStatus(),
                vet.getCrmv(),
                vet.getSpecialties(),
                vet.getAvailabilityStatus(),
                vet.getCreatedAt()
        );
    }
}
