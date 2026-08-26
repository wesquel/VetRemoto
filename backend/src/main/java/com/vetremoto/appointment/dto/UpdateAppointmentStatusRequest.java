package com.vetremoto.appointment.dto;

import com.vetremoto.appointment.domain.AppointmentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateAppointmentStatusRequest(
        @NotNull AppointmentStatus status,
        @Size(max = 300) String cancellationReason
) {
}
