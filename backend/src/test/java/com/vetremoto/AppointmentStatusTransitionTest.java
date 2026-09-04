package com.vetremoto;

import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.AppointmentStatusTransition;
import org.junit.jupiter.api.Test;

import static com.vetremoto.appointment.domain.AppointmentStatus.awaiting_citizen;
import static com.vetremoto.appointment.domain.AppointmentStatus.cancelled;
import static com.vetremoto.appointment.domain.AppointmentStatus.completed;
import static com.vetremoto.appointment.domain.AppointmentStatus.in_progress;
import static com.vetremoto.appointment.domain.AppointmentStatus.no_show;
import static com.vetremoto.appointment.domain.AppointmentStatus.queued;
import static org.assertj.core.api.Assertions.assertThat;

/** Maquina de estados do atendimento, com foco nas arestas do estado awaiting_citizen (fila). */
class AppointmentStatusTransitionTest {

    @Test
    void queuedCanBeCalled() {
        assertThat(AppointmentStatusTransition.isAllowed(queued, awaiting_citizen)).isTrue();
    }

    @Test
    void calledCitizenCanJoinOrTimeOutOrGiveUp() {
        assertThat(AppointmentStatusTransition.isAllowed(awaiting_citizen, in_progress)).isTrue();
        assertThat(AppointmentStatusTransition.isAllowed(awaiting_citizen, no_show)).isTrue();
        assertThat(AppointmentStatusTransition.isAllowed(awaiting_citizen, cancelled)).isTrue();
    }

    @Test
    void calledCitizenCannotSkipToTerminalCompleted() {
        assertThat(AppointmentStatusTransition.isAllowed(awaiting_citizen, completed)).isFalse();
        assertThat(AppointmentStatusTransition.isAllowed(awaiting_citizen, queued)).isFalse();
    }

    @Test
    void terminalStatesAreDeadEnds() {
        for (AppointmentStatus terminal : new AppointmentStatus[] {completed, cancelled, no_show}) {
            for (AppointmentStatus target : AppointmentStatus.values()) {
                assertThat(AppointmentStatusTransition.isAllowed(terminal, target)).isFalse();
            }
        }
    }
}
