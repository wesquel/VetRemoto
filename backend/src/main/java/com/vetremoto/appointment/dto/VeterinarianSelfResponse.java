package com.vetremoto.appointment.dto;

import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.identity.domain.User;

import java.util.List;

/** Visao enxuta que o proprio veterinario ve/edita na tela de Perfil. */
public record VeterinarianSelfResponse(
        String crmv,
        List<String> specialties,
        AvailabilityStatus availabilityStatus,
        String phone
) {

    public static VeterinarianSelfResponse from(Veterinarian vet, User user) {
        return new VeterinarianSelfResponse(vet.getCrmv(), vet.getSpecialties(), vet.getAvailabilityStatus(), user.getPhone());
    }
}
