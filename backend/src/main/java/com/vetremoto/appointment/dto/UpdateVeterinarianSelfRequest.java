package com.vetremoto.appointment.dto;

import com.vetremoto.appointment.domain.AvailabilityStatus;

/**
 * Auto-edicao do veterinario no proprio perfil — só os dois campos que a
 * prefeitura decidiu liberar (telefone e disponibilidade). Nome, e-mail, CRMV
 * e especialidades continuam exclusivos de {@link UpdateVeterinarianByAdminRequest}.
 */
public record UpdateVeterinarianSelfRequest(
        String phone,
        AvailabilityStatus availabilityStatus
) {
}
