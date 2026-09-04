package com.vetremoto.appointment.job;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.repository.AppointmentRepository;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.shared.tenant.TenantContext;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Fecha as chamadas de fila que ficaram sem resposta: um atendimento em
 * {@code awaiting_citizen} cujo {@code called_at} passou de
 * {@code vetremoto.queue.call-timeout-seconds} vira {@code no_show}, liberando o
 * veterinario pra chamar o proximo (a fila nunca trava esperando alguem que
 * fechou a aba).
 *
 * <p>Mesmo padrao do {@code StaleVideoMeetingSweeper}: bean separado
 * ({@code @Scheduled} nao roda em auto-invocacao) e escopo global via
 * {@link TenantContext#runAsGlobalSystem} — cada chamada de
 * {@code appointmentService.expireCall} roda na propria transacao, com
 * {@code SET LOCAL app.is_global_scope = 'true'} aplicado pelo
 * {@code TenantTransactionInterceptor} (a politica RLS de {@code appointments}
 * virou dupla na {@code V22} justamente pra isto).</p>
 */
@Slf4j
@Component
public class QueueCallTimeoutSweeper {

    private final AppointmentRepository appointmentRepository;
    private final AppointmentService appointmentService;
    private final long callTimeoutSeconds;

    public QueueCallTimeoutSweeper(
            AppointmentRepository appointmentRepository,
            AppointmentService appointmentService,
            @Value("${vetremoto.queue.call-timeout-seconds:60}") long callTimeoutSeconds) {
        this.appointmentRepository = appointmentRepository;
        this.appointmentService = appointmentService;
        this.callTimeoutSeconds = callTimeoutSeconds;
    }

    @Scheduled(
            fixedDelayString = "${vetremoto.queue.call-timeout-sweep-ms:15000}",
            initialDelayString = "${vetremoto.queue.call-timeout-initial-delay-ms:30000}")
    public void sweep() {
        TenantContext.runAsGlobalSystem(this::doSweep);
    }

    private void doSweep() {
        OffsetDateTime cutoff = OffsetDateTime.now().minusSeconds(callTimeoutSeconds);
        List<Appointment> expired = appointmentRepository.findByStatusAndCalledAtLessThan(
                AppointmentStatus.awaiting_citizen, cutoff);
        if (expired.isEmpty()) {
            return;
        }
        log.info("[queue-timeout] {} chamada(s) sem resposta -> no_show", expired.size());
        for (Appointment appointment : expired) {
            try {
                appointmentService.expireCall(appointment.getId());
            } catch (Exception e) {
                log.warn("[queue-timeout] falha ao expirar appointmentId={}: {}", appointment.getId(), e.toString());
            }
        }
    }
}
