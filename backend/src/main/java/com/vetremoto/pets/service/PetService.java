package com.vetremoto.pets.service;

import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.billing.domain.Contract;
import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.repository.ContractRepository;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.PetStatus;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.dto.CreatePetRequest;
import com.vetremoto.pets.dto.UpdatePetRequest;
import com.vetremoto.pets.event.PetActivatedEvent;
import com.vetremoto.pets.event.PetDeactivatedEvent;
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
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PetService {

    private final PetRepository petRepository;
    private final TutorRepository tutorRepository;
    private final AppointmentService appointmentService;
    private final ApplicationEventPublisher eventPublisher;
    private final FileValidationService fileValidationService;
    private final FileStorageService fileStorageService;
    private final FileRepository fileRepository;
    private final ContractRepository contractRepository;
    private final PlanRepository planRepository;

    @Transactional
    public Pet createPet(CreatePetRequest request) {
        Tutor tutor = resolveOrCreateCurrentTutor();
        String dedupKey = computeDeduplicationKey(tutor.getId(), request.name(), request.species().name(),
                request.birthDateApprox());

        List<Pet> candidates = petRepository.findByDeduplicationKey(dedupKey);
        if (!candidates.isEmpty()) {
            throw new PetDuplicateSuspectedException(candidates);
        }

        assertWithinLivesPerTutorLimit(tutor);

        Pet pet = new Pet();
        pet.setTenantId(tutor.getTenantId());
        pet.setTutorId(tutor.getId());
        pet.setName(request.name());
        pet.setSpecies(request.species());
        pet.setBreed(request.breed());
        pet.setSex(request.sex());
        pet.setBirthDateApprox(request.birthDateApprox());
        pet.setWeightKg(request.weightKg());
        pet.setSize(request.size());
        pet.setMicrochip(request.microchip());
        pet.setStatus(PetStatus.active);
        pet.setDeduplicationKey(dedupKey);

        pet = petRepository.save(pet);
        eventPublisher.publishEvent(new PetActivatedEvent(pet.getTenantId(), pet.getId()));
        return pet;
    }

    @Transactional(readOnly = true)
    public Page<Pet> listMyPets(Pageable pageable) {
        Tutor tutor = resolveOrCreateCurrentTutor();
        return petRepository.findByTutorId(tutor.getId(), pageable);
    }

    @Transactional(readOnly = true)
    public Pet getPetOwnedByCurrentTutor(UUID petId) {
        Pet pet = getPetOrThrow(petId);
        Tutor tutor = resolveOrCreateCurrentTutor();
        if (!pet.getTutorId().equals(tutor.getId())) {
            throw new ForbiddenException("Este pet nao pertence ao tutor autenticado.");
        }
        return pet;
    }

    /**
     * Detalhe de pet: tutor dono OU veterinario com atendimento vinculado a este pet
     * OU veterinario do mesmo tenant visualizando um pet na fila (queued/scheduled sem vet_id).
     *
     * <p>O vet precisa ver o nome/dados do pet na fila de atendimento antes de assumir
     * ou chamar o proximo — sem esta permissao, qualquer pet recem-solicitado por um
     * cidadao retornaria 403 no GET /pets/{id} para o veterinario.</p>
     */
    @Transactional(readOnly = true)
    public Pet getPetForCurrentActor(UUID petId) {
        Pet pet = getPetOrThrow(petId);

        if (SecurityUtils.hasRole("veterinarian")) {
            Veterinarian vet = appointmentService.currentVeterinarian();
            // Vet ja tem atendimento vinculado (atribuido, em andamento, concluido, etc.)
            if (appointmentService.vetHasAppointmentForPet(vet.getId(), petId)) {
                return pet;
            }
            // Pet esta na fila visivel ao vet (queued/awaiting sem vet_id, mesmo tenant)
            if (appointmentService.petHasQueuedAppointment(petId)) {
                return pet;
            }
            throw new ForbiddenException("Nenhum atendimento vincula este veterinario a este pet.");
        }

        Tutor tutor = resolveOrCreateCurrentTutor();
        if (!pet.getTutorId().equals(tutor.getId())) {
            throw new ForbiddenException("Este pet nao pertence ao tutor autenticado.");
        }
        return pet;
    }

    @Transactional
    public Pet updatePet(UUID petId, UpdatePetRequest request) {
        Pet pet = getPetOwnedByCurrentTutor(petId);

        if (request.name() != null) pet.setName(request.name());
        if (request.breed() != null) pet.setBreed(request.breed());
        if (request.sex() != null) pet.setSex(request.sex());
        if (request.birthDateApprox() != null) pet.setBirthDateApprox(request.birthDateApprox());
        if (request.weightKg() != null) pet.setWeightKg(request.weightKg());
        if (request.size() != null) pet.setSize(request.size());
        if (request.microchip() != null) pet.setMicrochip(request.microchip());

        return petRepository.save(pet);
    }

    /**
     * Upload de foto do pet. A chave de armazenamento e sempre gerada no servidor
     * ({@link FileStorageService#store}) — o cliente nunca envia nem escolhe uma
     * chave S3 diretamente (ver gap corrigido na Fase 5: {@code UpdatePetRequest}
     * antes aceitava um {@code photoS3Key} arbitrario do cliente).
     */
    @Transactional
    public Pet uploadPhoto(UUID petId, MultipartFile file) {
        Pet pet = getPetOwnedByCurrentTutor(petId);

        byte[] content;
        try {
            content = file.getBytes();
        } catch (java.io.IOException e) {
            throw new BusinessRuleException("Falha ao ler o arquivo enviado.");
        }

        String mimeType = fileValidationService.validateImage(content);
        String s3Key = fileStorageService.store(pet.getTenantId(), "pet", pet.getId(), file.getOriginalFilename(), content);

        FileEntity fileEntity = new FileEntity();
        fileEntity.setTenantId(pet.getTenantId());
        fileEntity.setOwnerType(FileOwnerType.pet);
        fileEntity.setOwnerId(pet.getId());
        fileEntity.setS3Key(s3Key);
        fileEntity.setMimeType(mimeType);
        fileEntity.setChecksum(sha256(content));
        fileEntity.setUploadedBy(SecurityUtils.getCurrentUserId());
        fileRepository.save(fileEntity);

        pet.setPhotoS3Key(s3Key);
        return petRepository.save(pet);
    }

    private String sha256(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular checksum da foto", e);
        }
    }

    @Transactional
    public void deactivatePet(UUID petId) {
        Pet pet = getPetOwnedByCurrentTutor(petId);
        if (appointmentService.hasBlockingAppointment(petId)) {
            throw new BusinessRuleException(
                    "Pet possui atendimento em andamento ou na fila — nao pode ser inativado.");
        }
        pet.setStatus(PetStatus.inactive);
        petRepository.save(pet);
        eventPublisher.publishEvent(new PetDeactivatedEvent(pet.getTenantId(), pet.getId()));
    }

    /**
     * "Vidas por tutor" — limite opcional definido no {@code Plan} do contrato atual do
     * municipio. Sem contrato atual (ambiente incompleto) ou plano sem o limite configurado
     * (NULL): nao bloqueia, comportamento igual ao de antes desta regra existir.
     */
    private void assertWithinLivesPerTutorLimit(Tutor tutor) {
        Contract contract = contractRepository.findByTenantIdAndIsCurrentTrue(tutor.getTenantId())
                .orElse(null);
        if (contract == null) {
            return;
        }
        Plan plan = planRepository.findById(contract.getPlanId()).orElse(null);
        if (plan == null || plan.getMaxLivesPerTutor() == null) {
            return;
        }
        long activeCount = petRepository.countByTutorIdAndStatus(tutor.getId(), PetStatus.active);
        if (activeCount >= plan.getMaxLivesPerTutor()) {
            throw new BusinessRuleException(
                    "Limite de %d pet(s) por tutor atingido para o plano contratado pelo municipio."
                            .formatted(plan.getMaxLivesPerTutor()));
        }
    }

    private Pet getPetOrThrow(UUID petId) {
        return petRepository.findById(petId)
                .orElseThrow(() -> new ResourceNotFoundException("Pet", petId));
    }

    private Tutor resolveOrCreateCurrentTutor() {
        UUID userId = SecurityUtils.getCurrentUserId();
        return tutorRepository.findByUserId(userId).orElseGet(() -> {
            Tutor tutor = new Tutor();
            tutor.setTenantId(TenantContext.getRequired());
            tutor.setUserId(userId);
            return tutorRepository.save(tutor);
        });
    }

    private String computeDeduplicationKey(UUID tutorId, String name, String species, Object birthDateApprox) {
        String raw = tutorId + "|" + name.trim().toLowerCase() + "|" + species + "|" + birthDateApprox;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular deduplication_key", e);
        }
    }
}
