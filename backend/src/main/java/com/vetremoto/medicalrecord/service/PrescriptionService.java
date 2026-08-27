package com.vetremoto.medicalrecord.service;

import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.medicalrecord.domain.MedicalRecord;
import com.vetremoto.medicalrecord.domain.Prescription;
import com.vetremoto.medicalrecord.domain.PrescriptionItem;
import com.vetremoto.medicalrecord.dto.CreatePrescriptionRequest;
import com.vetremoto.medicalrecord.dto.PrescriptionItemInput;
import com.vetremoto.medicalrecord.dto.PrescriptionResponse;
import com.vetremoto.medicalrecord.repository.MedicalRecordRepository;
import com.vetremoto.medicalrecord.repository.PrescriptionRepository;
import com.vetremoto.shared.domain.FileEntity;
import com.vetremoto.shared.domain.FileOwnerType;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.integration.FileStorageService;
import com.vetremoto.shared.integration.PdfGeneratorService;
import com.vetremoto.shared.repository.FileRepository;
import com.vetremoto.shared.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.MessageDigest;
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

    @Transactional
    public Prescription create(UUID medicalRecordId, CreatePrescriptionRequest request) {
        MedicalRecord record = medicalRecordRepository.findById(medicalRecordId)
                .orElseThrow(() -> new ResourceNotFoundException("MedicalRecord", medicalRecordId));
        appointmentService.currentVeterinarian(); // valida que o ator e um veterinario cadastrado

        Prescription prescription = new Prescription();
        prescription.setTenantId(record.getTenantId());
        prescription.setMedicalRecordId(record.getId());
        prescription.setIssuedBy(SecurityUtils.getCurrentUserId());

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
        List<String> lines = prescription.getItems().stream()
                .map(i -> "%s - %s - %s - %s".formatted(
                        i.getMedication(),
                        i.getDosage() != null ? i.getDosage() : "",
                        i.getFrequency() != null ? i.getFrequency() : "",
                        i.getDuration() != null ? i.getDuration() : ""))
                .toList();

        byte[] pdfBytes = pdfGeneratorService.generateSimplePdf("Prescricao Veterinaria - VetRemoto", lines);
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

    private String sha256Hex(byte[] data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(data));
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular checksum do PDF", e);
        }
    }
}
