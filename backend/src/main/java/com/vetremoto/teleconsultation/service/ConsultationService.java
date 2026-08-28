package com.vetremoto.teleconsultation.service;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.VideoSessionService;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.event.ConsultationEndedEvent;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * {@code {id}} nas rotas {@code /consultations/{id}/start} e {@code /consultations/{id}/end}
 * e o ID do <b>appointment</b>, nao da consultation — a consultation ainda nao existe antes
 * do "start" (relacao 1:1 criada sob demanda). Interpretacao adotada na ausencia de um ID
 * de consultation previamente exposto ao cliente.
 */
@Service
@RequiredArgsConstructor
public class ConsultationService {

    private final ConsultationRepository consultationRepository;
    private final AppointmentService appointmentService;
    private final VideoSessionService videoSessionService;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public Consultation start(UUID appointmentId) {
        Appointment appointment = appointmentService.getAppointment(appointmentId);
        Veterinarian vet = appointmentService.currentVeterinarian();

        if (appointment.getVetId() == null || !appointment.getVetId().equals(vet.getId())) {
            throw new ForbiddenException("Atendimento nao esta atribuido a este veterinario.");
        }

        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElseGet(() -> {
                    Consultation c = new Consultation();
                    c.setTenantId(appointment.getTenantId());
                    c.setAppointmentId(appointmentId);
                    return c;
                });

        if (consultation.getStartedAt() == null) {
            consultation.setStartedAt(OffsetDateTime.now());
        }
        consultation = consultationRepository.save(consultation);

        videoSessionService.createSession(consultation.getId());

        if (appointment.getStatus() == AppointmentStatus.queued || appointment.getStatus() == AppointmentStatus.scheduled) {
            appointmentService.updateStatus(appointmentId, AppointmentStatus.in_progress);
        }

        return consultation;
    }

    @Transactional
    public Consultation end(UUID appointmentId) {
        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation para appointment", appointmentId));

        Veterinarian vet = appointmentService.currentVeterinarian();
        Appointment appointment = appointmentService.getAppointment(appointmentId);
        if (appointment.getVetId() == null || !appointment.getVetId().equals(vet.getId())) {
            throw new ForbiddenException("Atendimento nao esta atribuido a este veterinario.");
        }

        consultation.setEndedAt(OffsetDateTime.now());
        consultation = consultationRepository.save(consultation);

        videoSessionService.endSession(consultation.getId());
        appointmentService.updateStatus(appointmentId, AppointmentStatus.completed);

        eventPublisher.publishEvent(new ConsultationEndedEvent(
                consultation.getTenantId(), appointmentId, appointment.getPetId()));

        return consultation;
    }

    /**
     * Unico jeito do cidadao (ou qualquer ator com posse do appointment) alcancar a
     * propria consultation — antes disso so o veterinario tinha como saber o {@code id}
     * dela (fechava um debito tecnico documentado: sem isso o chat/anexos do lado do
     * tutor nao tinham como funcionar).
     */
    @Transactional(readOnly = true)
    public Consultation getByAppointmentForCurrentActor(UUID appointmentId) {
        appointmentService.getAppointmentForCurrentActor(appointmentId);
        return consultationRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation para appointment", appointmentId));
    }

    public Duration durationOf(Consultation consultation) {
        if (consultation.getStartedAt() == null || consultation.getEndedAt() == null) {
            return Duration.ZERO;
        }
        return Duration.between(consultation.getStartedAt(), consultation.getEndedAt());
    }
}
