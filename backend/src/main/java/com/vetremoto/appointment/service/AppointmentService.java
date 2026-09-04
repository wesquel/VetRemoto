package com.vetremoto.appointment.service;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.AppointmentStatusTransition;
import com.vetremoto.appointment.domain.AppointmentType;
import com.vetremoto.appointment.domain.AvailabilityStatus;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.dto.AttachmentResponse;
import com.vetremoto.appointment.dto.CreateAppointmentRequest;
import com.vetremoto.appointment.dto.PatientSummary;
import com.vetremoto.appointment.dto.QueueStatusResponse;
import com.vetremoto.appointment.event.AppointmentCallExpiredEvent;
import com.vetremoto.appointment.event.AppointmentCalledEvent;
import com.vetremoto.appointment.event.AppointmentClaimedEvent;
import com.vetremoto.appointment.repository.AppointmentRepository;
import com.vetremoto.appointment.repository.VeterinarianRepository;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.repository.PetRepository;
import com.vetremoto.pets.repository.TutorRepository;
import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.domain.FileOwnerType;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.exception.ForbiddenException;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.FileStorageService;
import com.vetremoto.shared.integration.FileValidationService;
import com.vetremoto.shared.repository.FileRepository;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.shared.tenant.TenantContext;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.MessageDigest;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    /** Estados que contam como "atendimento ativo" (1 por tutor; bloqueiam inativar o pet). */
    private static final List<AppointmentStatus> BLOCKING_STATUSES = List.of(
            AppointmentStatus.queued, AppointmentStatus.awaiting_citizen, AppointmentStatus.in_progress);

    /** Estados visiveis na fila do vet (sem vet_id) — permite visualizar dados do pet antes de assumir. */
    private static final List<AppointmentStatus> QUEUE_VISIBLE_STATUSES = List.of(
            AppointmentStatus.queued, AppointmentStatus.awaiting_citizen);

    private static final int ETA_SAMPLE_SIZE = 10;
    private static final int ETA_MIN_SAMPLES = 3;

    private final AppointmentRepository appointmentRepository;
    private final PetRepository petRepository;
    private final TutorRepository tutorRepository;
    private final VeterinarianRepository veterinarianRepository;
    private final ConsultationRepository consultationRepository;
    private final FileRepository fileRepository;
    private final FileStorageService fileStorageService;
    private final FileValidationService fileValidationService;
    private final ApplicationEventPublisher eventPublisher;

    /** Limite (s) pro cidadao entrar depois de chamado; alem disso o sweeper marca no_show. */
    @Value("${vetremoto.queue.call-timeout-seconds:60}")
    private long callTimeoutSeconds;

    @Transactional
    public Appointment createAppointment(CreateAppointmentRequest request) {
        // Sem tutor = sem pet cadastrado. Nao e "proibido" (403 → /acesso-negado
        // no front), e uma pre-condicao de negocio: cadastre um pet primeiro.
        Tutor tutor = tutorRepository.findByUserId(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new BusinessRuleException("Cadastre um pet antes de solicitar um atendimento."));

        Pet pet = petRepository.findById(request.petId())
                .orElseThrow(() -> new ResourceNotFoundException("Pet", request.petId()));

        if (!pet.getTutorId().equals(tutor.getId())) {
            throw new ForbiddenException("Este pet nao pertence ao tutor autenticado.");
        }

        // Um cidadao so pode ter UM atendimento ativo (na fila ou em andamento)
        // por vez, somando todos os seus pets — sem isto da pra abrir varias
        // solicitacoes de uma vez e ocupar a fila em duplicidade.
        List<UUID> tutorPetIds = petRepository.findIdsByTutorId(tutor.getId());
        if (appointmentRepository.existsByPetIdInAndStatusIn(tutorPetIds, BLOCKING_STATUSES)) {
            throw new BusinessRuleException(
                    "Voce ja possui um atendimento na fila ou em andamento. Conclua-o antes de solicitar outro.");
        }

        Appointment appointment = new Appointment();
        appointment.setTenantId(TenantContext.getRequired());
        appointment.setPetId(pet.getId());
        appointment.setReasonText(request.reasonText());
        appointment.setTriageClassification(request.triageClassification());
        appointment.setAppointmentType(request.appointmentType());
        appointment.setScheduledAt(request.scheduledAt());
        appointment.setStatus(AppointmentStatus.queued);

        // emergency_redirect: cria o registro normalmente, apenas fica marcado para triagem — nao bloqueia.
        return appointmentRepository.save(appointment);
    }

    @Transactional(readOnly = true)
    public Page<Appointment> listForCurrentCitizen(Pageable pageable) {
        // Cidadao sem tutor ainda (nunca cadastrou um pet) e um estado NORMAL,
        // nao um acesso proibido — a lista dele so esta vazia. O 403 aqui
        // derrubava o cidadao pra /acesso-negado ao abrir "Meus Atendimentos"
        // antes de cadastrar o primeiro pet.
        Tutor tutor = tutorRepository.findByUserId(SecurityUtils.getCurrentUserId()).orElse(null);
        if (tutor == null) {
            return Page.empty(pageable);
        }
        List<UUID> petIds = petRepository.findIdsByTutorId(tutor.getId());
        if (petIds.isEmpty()) {
            return Page.empty(pageable);
        }
        return appointmentRepository.findByPetIdIn(petIds, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Appointment> listForCurrentVeterinarian(Pageable pageable) {
        Veterinarian vet = currentVeterinarian();
        return appointmentRepository.findOwnAndQueueForVet(vet.getId(), AppointmentStatus.queued, pageable);
    }

    /** {@code municipal_admin}: fila geral do tenant — RLS ja restringe ao tenant do ator. */
    @Transactional(readOnly = true)
    public Page<Appointment> listForTenantStaff(Pageable pageable) {
        return appointmentRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public Appointment getAppointment(UUID id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", id));
    }

    /**
     * Detalhe com checagem de posse: citizen dono do pet, veterinario atribuido
     * (ou item ainda na fila, nao atribuido), ou {@code municipal_admin}/{@code platform_admin}
     * (RLS ja restringe ao tenant do ator).
     */
    @Transactional(readOnly = true)
    public Appointment getAppointmentForCurrentActor(UUID id) {
        Appointment appointment = getAppointment(id);

        if (SecurityUtils.hasRole("citizen")) {
            Tutor tutor = tutorRepository.findByUserId(SecurityUtils.getCurrentUserId()).orElse(null);
            Pet pet = petRepository.findById(appointment.getPetId()).orElse(null);
            boolean owns = tutor != null && pet != null && pet.getTutorId().equals(tutor.getId());
            if (!owns) {
                throw new ForbiddenException("Este atendimento nao pertence ao tutor autenticado.");
            }
        } else if (SecurityUtils.hasRole("veterinarian") && !SecurityUtils.hasRole("municipal_admin")) {
            Veterinarian vet = currentVeterinarian();
            boolean visible = appointment.getVetId() == null
                    ? appointment.getStatus() == AppointmentStatus.queued
                    : appointment.getVetId().equals(vet.getId());
            if (!visible) {
                throw new ForbiddenException("Atendimento atribuido a outro veterinario.");
            }
        }
        // municipal_admin/platform_admin: RLS ja restringe ao tenant; sem checagem adicional.

        return appointment;
    }

    @Transactional
    public Appointment updateStatus(UUID id, AppointmentStatus newStatus) {
        Appointment appointment = getAppointment(id);
        if (!AppointmentStatusTransition.isAllowed(appointment.getStatus(), newStatus)) {
            throw new BusinessRuleException(
                    "Transicao invalida: %s -> %s".formatted(appointment.getStatus(), newStatus));
        }
        appointment.setStatus(newStatus);
        return appointmentRepository.save(appointment);
    }

    /** Auto-atribuicao pelo veterinario ("claim" da fila) — ver gap documentado no plano. */
    @Transactional
    public Appointment claimForCurrentVet(UUID id) {
        Veterinarian vet = currentVeterinarian();
        Appointment appointment = getAppointment(id);

        if (appointment.getVetId() != null) {
            throw new BusinessRuleException("Atendimento ja possui veterinario atribuido.");
        }
        if (appointment.getStatus() != AppointmentStatus.queued) {
            throw new BusinessRuleException("So e possivel atribuir atendimentos na fila (status=queued).");
        }

        appointment.setVetId(vet.getId());
        appointment = appointmentRepository.save(appointment);

        eventPublisher.publishEvent(new AppointmentClaimedEvent(
                appointment.getTenantId(), appointment.getId(), appointment.getPetId(), vet.getId()));

        return appointment;
    }

    // ── Fila de atendimento (FIFO + "e a sua vez") ───────────────────────────

    /**
     * "Chamar proximo": pega a cabeca da fila de demanda ({@code on_demand},
     * {@code queued}, sem vet) com {@code FOR UPDATE SKIP LOCKED} e a coloca em
     * {@code awaiting_citizen}. O cidadao entao tem {@link #callTimeoutSeconds}s
     * pra entrar (senao o {@code QueueCallTimeoutSweeper} marca {@code no_show}).
     */
    @Transactional
    public Appointment callNextInQueue() {
        Veterinarian vet = currentVeterinarian();

        if (appointmentRepository.existsByVetIdAndStatusIn(vet.getId(),
                List.of(AppointmentStatus.awaiting_citizen, AppointmentStatus.in_progress))) {
            throw new BusinessRuleException(
                    "Voce ja tem um atendimento em andamento. Conclua antes de chamar o proximo.");
        }

        Appointment head = appointmentRepository.lockNextInQueue(TenantContext.getRequired())
                .orElseThrow(() -> new BusinessRuleException("Nao ha ninguem na fila de atendimento."));

        head.setVetId(vet.getId());
        head.setStatus(AppointmentStatus.awaiting_citizen);
        head.setCalledAt(OffsetDateTime.now());
        head = appointmentRepository.save(head);

        eventPublisher.publishEvent(new AppointmentCalledEvent(
                head.getTenantId(), head.getId(), head.getPetId(), vet.getId()));

        return head;
    }

    /**
     * Chamada expirou (cidadao nao entrou a tempo). Idempotente: se ele entrou
     * no meio-tempo ({@code in_progress}), nao faz nada. Publica
     * {@link AppointmentCallExpiredEvent} dentro da transacao pro
     * {@code @TransactionalEventListener(AFTER_COMMIT)} do dispatcher disparar.
     */
    @Transactional
    public void expireCall(UUID appointmentId) {
        Appointment appointment = getAppointment(appointmentId);
        if (appointment.getStatus() != AppointmentStatus.awaiting_citizen) {
            return;
        }
        appointment.setStatus(AppointmentStatus.no_show);
        appointment = appointmentRepository.save(appointment);
        eventPublisher.publishEvent(new AppointmentCallExpiredEvent(
                appointment.getTenantId(), appointment.getId(), appointment.getPetId()));
    }

    /** Situacao do cidadao na fila — polida pela tela de espera a cada ~5s. */
    @Transactional(readOnly = true)
    public QueueStatusResponse getQueueStatus(UUID appointmentId) {
        Appointment appointment = getAppointmentForCurrentActor(appointmentId);
        int availableVets = (int) veterinarianRepository.countByAvailabilityStatus(AvailabilityStatus.available);

        if (appointment.getStatus() == AppointmentStatus.awaiting_citizen) {
            OffsetDateTime deadline = appointment.getCalledAt() == null
                    ? null
                    : appointment.getCalledAt().plusSeconds(callTimeoutSeconds);
            return new QueueStatusResponse(
                    appointment.getStatus(), 0, 0, null, availableVets, appointment.getCalledAt(), deadline);
        }

        boolean inDemandQueue = appointment.getStatus() == AppointmentStatus.queued
                && appointment.getAppointmentType() == AppointmentType.on_demand;
        if (!inDemandQueue) {
            return new QueueStatusResponse(appointment.getStatus(), 0, 0, null, availableVets, null, null);
        }

        int peopleAhead = (int) appointmentRepository.countByAppointmentTypeAndStatusAndCreatedAtLessThan(
                AppointmentType.on_demand, AppointmentStatus.queued, appointment.getCreatedAt());
        return new QueueStatusResponse(
                appointment.getStatus(), peopleAhead + 1, peopleAhead,
                estimateWaitMinutes(peopleAhead), availableVets, null, null);
    }

    private Integer estimateWaitMinutes(int peopleAhead) {
        if (peopleAhead == 0) {
            return 0;
        }
        List<Consultation> recent = consultationRepository.findRecentCompleted(PageRequest.of(0, ETA_SAMPLE_SIZE));
        if (recent.size() < ETA_MIN_SAMPLES) {
            return null;
        }
        double avgMinutes = recent.stream()
                .mapToLong(c -> Math.max(0, Duration.between(c.getStartedAt(), c.getEndedAt()).toMinutes()))
                .average()
                .orElse(0);
        return avgMinutes <= 0 ? null : (int) Math.round(avgMinutes * peopleAhead);
    }

    public boolean hasBlockingAppointment(UUID petId) {
        return appointmentRepository.existsByPetIdAndStatusIn(petId, BLOCKING_STATUSES);
    }

    /** Usado pelo modulo de Pets para liberar a visualizacao de um pet ao vet atribuido. */
    public boolean vetHasAppointmentForPet(UUID vetId, UUID petId) {
        return appointmentRepository.existsByPetIdAndVetId(petId, vetId);
    }

    /**
     * Verifica se o pet possui algum appointment na fila (queued/awaiting_citizen)
     * sem vet_id atribuido. Usado pelo modulo de Pets para permitir que veterinarios
     * do mesmo tenant vejam os dados do pet na tela de fila antes de assumir.
     *
     * <p>Seguranca: o RLS do PostgreSQL garante que so appointments do mesmo tenant
     * do vet sao visiveis — nao ha risco de cross-tenant.</p>
     */
    public boolean petHasQueuedAppointment(UUID petId) {
        return appointmentRepository.existsByPetIdAndVetIdIsNullAndStatusIn(
                petId, QUEUE_VISIBLE_STATUSES);
    }

    public Veterinarian currentVeterinarian() {
        return veterinarianRepository.findByUserId(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new ForbiddenException("Usuario nao e um veterinario cadastrado."));
    }

    /**
     * Anexo enviado pelo tutor ao solicitar o atendimento (antes de existir
     * consultation/medical_record) — mesmo padrao de {@code PetService.uploadPhoto}.
     */
    @Transactional
    public AttachmentResponse uploadAttachment(UUID appointmentId, MultipartFile file) {
        Appointment appointment = getAppointmentForCurrentActor(appointmentId);

        byte[] content;
        try {
            content = file.getBytes();
        } catch (java.io.IOException e) {
            throw new BusinessRuleException("Falha ao ler o arquivo enviado.");
        }

        String mimeType = fileValidationService.validateDocument(content);
        String s3Key = fileStorageService.store(
                appointment.getTenantId(), "appointment", appointment.getId(), file.getOriginalFilename(), content);

        FileEntity fileEntity = new FileEntity();
        fileEntity.setTenantId(appointment.getTenantId());
        fileEntity.setOwnerType(FileOwnerType.appointment);
        fileEntity.setOwnerId(appointment.getId());
        fileEntity.setS3Key(s3Key);
        fileEntity.setMimeType(mimeType);
        fileEntity.setChecksum(sha256(content));
        fileEntity.setUploadedBy(SecurityUtils.getCurrentUserId());
        FileEntity saved = fileRepository.save(fileEntity);
        return AttachmentResponse.from(saved, fileStorageService);
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> listAttachments(UUID appointmentId) {
        getAppointmentForCurrentActor(appointmentId);
        return fileRepository.findByOwnerTypeAndOwnerId(FileOwnerType.appointment, appointmentId).stream()
                .map(file -> AttachmentResponse.from(file, fileStorageService))
                .toList();
    }

    /** "Meus Pacientes": pets distintos com pelo menos um atendimento assumido por este vet. */
    @Transactional(readOnly = true)
    public List<PatientSummary> listPatientsForCurrentVet() {
        Veterinarian vet = currentVeterinarian();
        List<Appointment> appointments = appointmentRepository.findByVetIdOrderByCreatedAtDesc(vet.getId());

        Map<UUID, List<Appointment>> byPet = new LinkedHashMap<>();
        for (Appointment appointment : appointments) {
            byPet.computeIfAbsent(appointment.getPetId(), key -> new java.util.ArrayList<>()).add(appointment);
        }

        Map<UUID, Pet> pets = petRepository.findAllById(byPet.keySet()).stream()
                .collect(java.util.stream.Collectors.toMap(Pet::getId, pet -> pet));

        return byPet.entrySet().stream()
                .filter(entry -> pets.containsKey(entry.getKey()))
                .map(entry -> {
                    Pet pet = pets.get(entry.getKey());
                    List<Appointment> petAppointments = entry.getValue(); // ja vem desc por createdAt
                    return new PatientSummary(
                            pet.getId(),
                            pet.getName(),
                            pet.getSpecies(),
                            petAppointments.get(0).getCreatedAt(),
                            petAppointments.size());
                })
                .sorted(Comparator.comparing(PatientSummary::lastAppointmentAt).reversed())
                .toList();
    }

    private String sha256(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (Exception e) {
            throw new BusinessRuleException("Falha ao processar o arquivo enviado.");
        }
    }
}
