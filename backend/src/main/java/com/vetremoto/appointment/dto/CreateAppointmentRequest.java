package com.vetremoto.appointment.dto;

import com.vetremoto.appointment.domain.AppointmentType;
import com.vetremoto.appointment.domain.TriageClassification;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * {@code tenant_id}/{@code tutor_id} nunca sao aceitos aqui — resolvidos a partir
 * do JWT e da posse do pet no Service.
 */
public record CreateAppointmentRequest(

        @NotNull UUID petId,

        @NotNull @Size(min = 5, max = 500) String reasonText,

        @NotNull TriageClassification triageClassification,

        @NotNull AppointmentType appointmentType,

        OffsetDateTime scheduledAt
) {

    /** Replica em Bean Validation o CHECK do banco {@code ck_appointments_scheduled_at}. */
    @AssertTrue(message = "scheduledAt e obrigatorio quando appointmentType=scheduled, e deve ser omitido quando on_demand")
    public boolean isScheduledAtConsistent() {
        if (appointmentType == null) {
            return true;
        }
        return switch (appointmentType) {
            case scheduled -> scheduledAt != null;
            case on_demand -> scheduledAt == null;
        };
    }
}
