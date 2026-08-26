package com.vetremoto.appointment.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.AppointmentType;
import com.vetremoto.appointment.domain.TriageClassification;

import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AppointmentResponse(
        UUID id,
        UUID petId,
        UUID vetId,
        String reasonText,
        TriageClassification triageClassification,
        AppointmentType appointmentType,
        AppointmentStatus status,
        OffsetDateTime scheduledAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static AppointmentResponse from(Appointment a) {
        return new AppointmentResponse(
                a.getId(), a.getPetId(), a.getVetId(), a.getReasonText(),
                a.getTriageClassification(), a.getAppointmentType(), a.getStatus(),
                a.getScheduledAt(), a.getCreatedAt(), a.getUpdatedAt());
    }
}
