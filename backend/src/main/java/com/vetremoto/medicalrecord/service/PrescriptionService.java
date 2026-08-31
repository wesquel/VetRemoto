package com.vetremoto.medicalrecord.service;

import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.repository.VeterinarianRepository;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.medicalrecord.domain.MedicalRecord;
import com.vetremoto.medicalrecord.domain.Prescription;
import com.vetremoto.medicalrecord.domain.PrescriptionItem;
import com.vetremoto.medicalrecord.dto.CreatePrescriptionRequest;
import com.vetremoto.medicalrecord.dto.PrescriptionItemInput;
import com.vetremoto.medicalrecord.dto.PrescriptionResponse;
import com.vetremoto.medicalrecord.repository.MedicalRecordRepository;
import com.vetremoto.medicalrecord.repository.PrescriptionRepository;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.repository.PetRepository;
import com.vetremoto.pets.repository.TutorRepository;
import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.domain.FileOwnerType;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.FileStorageService;
import com.vetremoto.shared.integration.PdfGeneratorService;
import com.vetremoto.shared.integration.PrescriptionPdfData;
import com.vetremoto.shared.repository.FileRepository;
import com.vetremoto.shared.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final FileRepository fileRepository;
    private final AppointmentService appointmentService;
    private final PdfGeneratorService pdfGeneratorService;
    private final FileStorageService fileStorageService;
    private final PetRepository petRepository;
    private final TutorRepository tutorRepository;
    private final VeterinarianRepository veterinarianRepository;
    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;

    @Transactional
    public Prescription create(UUID medicalRecordId, CreatePrescriptionRequest request) {
        MedicalRecord record = medicalRecordRepository.findById(medicalRecordId)
                .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord", medicalRecordId));
        appointmentService.currentVeterinarian(); // valida que o ator e um veterinario cadastrado

        Prescription prescription = new Prescription();
        prescription.setTenantId(record.getTenantId());
        prescription.setMedicalRecordId(record.getId());
        prescription.setIssuedBy(SecurityUtils.getCurrentUserId());
        prescription.setNotes(request.notes());

        short order = 0;
        for (PrescriptionItemInput input : request.items()) {
            PrescriptionItem item = new PrescriptionItem();
            item.setMedication(input.medication());
            item.setDosage(input.dosage());
            item.setFrequency(input.frequency());
            item.setDuration(input.duration());
            item.setSortOrder(order++);
            prescription.addItem(item);
        }

        return prescriptionRepository.save(prescription);
    }

    /**
     * Mapeia para {@link PrescriptionResponse} aqui dentro (não no controller) de
     * propósito: {@code Prescription.items} é {@code FetchType.LAZY} — inicializar
     * fora da transação (ex.: no controller, após este método retornar) lança
     * {@code LazyInitializationException} e vira um 500 sem nenhuma pista do motivo.
     */
    @Transactional(readOnly = true)
    public List<PrescriptionResponse> listByMedicalRecord(UUID medicalRecordId) {
        return prescriptionRepository.findByMedicalRecordId(medicalRecordId).stream()
                .map(PrescriptionResponse::from)
                .toList();
    }

    @Transactional
    public String getSignedPdfUrl(UUID prescriptionId) {
        Prescription prescription = prescriptionRepository.findById(prescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription", prescriptionId));

        if (prescription.getPdfFileId() == null) {
            FileEntity file = generateAndStorePdf(prescription);
            prescription.setPdfFileId(file.getId());
            prescriptionRepository.save(prescription);
            return fileStorageService.generateSignedUrl(file.getS3Key());
        }

        FileEntity file = fileRepository.findById(prescription.getPdfFileId())
                .orElseThrow(() -> new ResourceNotFoundException("Arquivo do PDF", prescription.getPdfFileId()));
        return fileStorageService.generateSignedUrl(file.getS3Key());
    }

    private FileEntity generateAndStorePdf(Prescription prescription) {
        PrescriptionPdfData data = buildPdfData(prescription);
        byte[] pdfBytes = pdfGeneratorService.generatePrescriptionPdf(data);
        String filename = "prescricao-" + prescription.getId() + ".pdf";
        String s3Key = fileStorageService.store(prescription.getTenantId(), "prescription",
                prescription.getId(), filename, pdfBytes);

        FileEntity file = new FileEntity();
        file.setTenantId(prescription.getTenantId());
        file.setOwnerType(FileOwnerType.prescription);
        file.setOwnerId(prescription.getId());
        file.setS3Key(s3Key);
        file.setMimeType("application/pdf");
        file.setChecksum(sha256Hex(pdfBytes));
        file.setUploadedBy(SecurityUtils.getCurrentUserId());
        return fileRepository.save(file);
    }

    /**
     * Resolve tudo que {@link PrescriptionPdfData} precisa a partir do
     * {@code Prescription} já persistido — {@code MedicalRecord} (pet/vet) →
     * {@code Pet} → {@code Tutor} → {@code User} do tutor, {@code Veterinarian} →
     * {@code User} do vet, {@code Tenant} pro nome do município.
     */
    private PrescriptionPdfData buildPdfData(Prescription prescription) {
        MedicalRecord record = medicalRecordRepository.findById(prescription.getMedicalRecordId())
                .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord", prescription.getMedicalRecordId()));
        Pet pet = petRepository.findById(record.getPetId())
                .orElseThrow(() -> new ResourceNotFoundException("Pet", record.getPetId()));
        Tutor tutor = tutorRepository.findById(pet.getTutorId())
                .orElseThrow(() -> new ResourceNotFoundException("Tutor", pet.getTutorId()));
        User tutorUser = userRepository.findById(tutor.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", tutor.getUserId()));
        Veterinarian vet = veterinarianRepository.findById(record.getVetId())
                .orElseThrow(() -> new ResourceNotFoundException("Veterinarian", record.getVetId()));
        User vetUser = userRepository.findById(vet.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User", vet.getUserId()));
        Tenant tenant = tenantRepository.findById(prescription.getTenantId())
                .orElseThrow(() -> new ResourceNotFoundException("Tenant", prescription.getTenantId()));

        List<PrescriptionPdfData.Item> items = prescription.getItems().stream()
                .map(i -> new PrescriptionPdfData.Item(i.getMedication(), i.getDosage(), i.getFrequency(), i.getDuration()))
                .toList();

        return new PrescriptionPdfData(
                prescription.getId(),
                OffsetDateTime.now(),
                tenant.getName(),
                vetUser.getFullName(),
                vet.getCrmv(),
                pet.getName(),
                pet.getSpecies() != null ? speciesLabel(pet.getSpecies().name()) : null,
                pet.getBreed(),
                pet.getSex(),
                approximateAge(pet.getBirthDateApprox()),
                formatWeight(pet.getWeightKg()),
                pet.getMicrochip(),
                tutorUser.getFullName(),
                tutor.getCpf(),
                tutor.getPhone(),
                tutor.getAddress(),
                items,
                prescription.getNotes());
    }

    /** Só dog/cat existem no backend (ver PetSpecies) — mesmo mapeamento do pet-species.pipe.ts do frontend. */
    private String speciesLabel(String species) {
        return switch (species) {
            case "dog" -> "Cachorro";
            case "cat" -> "Gato";
            default -> species;
        };
    }

    private String approximateAge(LocalDate birthDateApprox) {
        if (birthDateApprox == null) {
            return null;
        }
        Period age = Period.between(birthDateApprox, LocalDate.now());
        if (age.getYears() >= 1) {
            return age.getYears() + (age.getYears() == 1 ? " ano" : " anos");
        }
        int months = age.getMonths();
        return months + (months == 1 ? " mês" : " meses");
    }

    private String formatWeight(java.math.BigDecimal weightKg) {
        if (weightKg == null) {
            return null;
        }
        return weightKg.setScale(1, RoundingMode.HALF_UP).toString().replace('.', ',') + " kg";
    }

    private String sha256Hex(byte[] data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(data));
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular checksum do PDF", e);
        }
    }
}
