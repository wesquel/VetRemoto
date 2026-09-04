package com.vetremoto.teleconsultation.service;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.VideoSessionService;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.domain.ConsultationChannel;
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

        Consultation consultation = ensureRoom(appointment);

        if (appointment.getStatus() == AppointmentStatus.queued || appointment.getStatus() == AppointmentStatus.scheduled) {
            appointmentService.updateStatus(appointmentId, AppointmentStatus.in_progress);
        }

        return consultation;
    }

    /**
     * Cidadao entra no atendimento depois de ser chamado ("E a sua vez!" →
     * "Entrar no atendimento"). So vale em {@code awaiting_citizen}; transiciona
     * pra {@code in_progress} e so entao cria a sala de video (se o cidadao nunca
     * entra, nenhuma sala Chime chega a nascer). Tudo numa transacao — se a
     * criacao da sala falhar, a transicao volta atras.
     */
    @Transactional
    public Consultation citizenJoin(UUID appointmentId) {
        Appointment appointment = appointmentService.getAppointmentForCurrentActor(appointmentId);

        if (appointment.getStatus() != AppointmentStatus.awaiting_citizen) {
            throw new BusinessRuleException("Este atendimento nao esta chamando voce agora.");
        }

        appointmentService.updateStatus(appointmentId, AppointmentStatus.in_progress);
        return ensureRoom(appointment);
    }

    /**
     * Cria (ou recupera) a {@link Consultation} 1:1 do appointment, marca
     * {@code startedAt} e provisiona a sala de video — idempotente no provedor,
     * pra o outro participante entrar na MESMA sala e sobreviver a um refresh.
     * Nao mexe no status do appointment (isso e do chamador).
     */
    private Consultation ensureRoom(Appointment appointment) {
        Consultation consultation = consultationRepository.findByAppointmentId(appointment.getId())
                .orElseGet(() -> {
                    Consultation c = new Consultation();
                    c.setTenantId(appointment.getTenantId());
                    c.setAppointmentId(appointment.getId());
                    return c;
                });

        if (consultation.getStartedAt() == null) {
            consultation.setStartedAt(OffsetDateTime.now());
        }
        consultation = consultationRepository.save(consultation);

        if (consultation.getChannel() == ConsultationChannel.video && consultation.getVideoMeetingId() == null) {
            consultation.setVideoMeetingId(videoSessionService.createSession(consultation.getId()));
            consultation = consultationRepository.save(consultation);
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

        videoSessionService.endSession(consultation.getId(), consultation.getVideoMeetingId());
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

    /**
     * Credenciais de entrada na sala de video (Chime SDK) para o ator autenticado
     * — veterinario designado ou cidadao dono do pet do atendimento (mesma autz de
     * {@link AppointmentService#getAppointmentForCurrentActor}). So enquanto a
     * consulta esta em andamento (start feito, end nao).
     *
     * @return {@code null} quando o perfil ativo nao tem video real (ambiente local)
     */
    @Transactional(readOnly = true)
    public VideoSessionService.JoinCredentials videoCredentials(UUID appointmentId) {
        appointmentService.getAppointmentForCurrentActor(appointmentId);

        Consultation consultation = consultationRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation para appointment", appointmentId));

        if (consultation.getChannel() != ConsultationChannel.video) {
            throw new BusinessRuleException("Esta teleconsulta nao usa canal de video.");
        }
        if (consultation.getStartedAt() == null || consultation.getEndedAt() != null) {
            throw new BusinessRuleException("A teleconsulta nao esta em andamento.");
        }

        return videoSessionService.joinCredentials(
                consultation.getId(), consultation.getVideoMeetingId(), SecurityUtils.getCurrentUserId());
    }

    public Duration durationOf(Consultation consultation) {
        if (consultation.getStartedAt() == null || consultation.getEndedAt() == null) {
            return Duration.ZERO;
        }
        return Duration.between(consultation.getStartedAt(), consultation.getEndedAt());
    }
}
