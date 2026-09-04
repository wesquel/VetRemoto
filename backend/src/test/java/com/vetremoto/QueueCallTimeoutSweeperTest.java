package com.vetremoto;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.job.QueueCallTimeoutSweeper;
import com.vetremoto.appointment.repository.AppointmentRepository;
import com.vetremoto.appointment.service.AppointmentService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Sweeper de timeout da chamada de fila — repositorio/serviço mockados, sem
 * Spring. Foca na regra de risco: so as chamadas em aberto vencidas sao
 * expiradas, e uma falha isolada nao derruba a varredura.
 */
class QueueCallTimeoutSweeperTest {

    private final AppointmentRepository appointmentRepository = mock(AppointmentRepository.class);
    private final AppointmentService appointmentService = mock(AppointmentService.class);
    private final QueueCallTimeoutSweeper sweeper =
            new QueueCallTimeoutSweeper(appointmentRepository, appointmentService, 60);

    @Test
    void expiresEveryOverdueCall() {
        when(appointmentRepository.findByStatusAndCalledAtLessThan(eq(AppointmentStatus.awaiting_citizen), any()))
                .thenReturn(List.of(new Appointment(), new Appointment(), new Appointment()));

        sweeper.sweep();

        verify(appointmentService, times(3)).expireCall(any());
    }

    @Test
    void nothingOverdueMeansNoWork() {
        when(appointmentRepository.findByStatusAndCalledAtLessThan(any(), any())).thenReturn(List.of());

        sweeper.sweep();

        verify(appointmentService, never()).expireCall(any());
    }

    @Test
    void oneFailureDoesNotStopTheRest() {
        when(appointmentRepository.findByStatusAndCalledAtLessThan(any(), any()))
                .thenReturn(List.of(new Appointment(), new Appointment()));
        doThrow(new RuntimeException("boom")).doNothing().when(appointmentService).expireCall(any());

        sweeper.sweep();

        verify(appointmentService, times(2)).expireCall(any());
    }
}
