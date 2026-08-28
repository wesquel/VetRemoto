package com.vetremoto.appointment.dto;

import com.vetremoto.pets.domain.PetSpecies;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Um "paciente" do veterinario atual: pet distinto com pelo menos um atendimento seu. */
public record PatientSummary(
        UUID petId,
        String petName,
        PetSpecies petSpecies,
        OffsetDateTime lastAppointmentAt,
        long appointmentsCount
) {
}
