package com.vetremoto.medicalrecord.controller;

import com.vetremoto.medicalrecord.domain.Prescription;
import com.vetremoto.medicalrecord.dto.CreatePrescriptionRequest;
import com.vetremoto.medicalrecord.dto.PrescriptionPdfResponse;
import com.vetremoto.medicalrecord.dto.PrescriptionResponse;
import com.vetremoto.medicalrecord.service.PrescriptionService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

/** Prescricoes — roadmap 4C / {@code vetremoto-api-prontuario.yaml}. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Prescriptions", description = "Prescricoes emitidas em consultas")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    @PostMapping("/medical-records/{medicalRecordId}/prescriptions")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Emitir prescricao")
    public ResponseEntity<ApiResponse<PrescriptionResponse>> create(
            @PathVariable UUID medicalRecordId, @Valid @RequestBody CreatePrescriptionRequest request) {
        Prescription prescription = prescriptionService.create(medicalRecordId, request);
        return ResponseEntity.status(201).body(ApiResponse.created(PrescriptionResponse.from(prescription)));
    }

    @GetMapping("/medical-records/{medicalRecordId}/prescriptions")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Listar prescricoes do prontuario")
    public ResponseEntity<ApiResponse<List<PrescriptionResponse>>> list(@PathVariable UUID medicalRecordId) {
        List<PrescriptionResponse> items = prescriptionService.listByMedicalRecord(medicalRecordId).stream()
                .map(PrescriptionResponse::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @GetMapping("/prescriptions/{id}/pdf")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Gerar/obter PDF da prescricao (URL assinada)")
    public ResponseEntity<ApiResponse<PrescriptionPdfResponse>> pdf(@PathVariable UUID id) {
        String url = prescriptionService.getSignedPdfUrl(id);
        OffsetDateTime expiresAt = OffsetDateTime.ofInstant(Instant.now().plusSeconds(900), ZoneOffset.UTC);
        return ResponseEntity.ok(ApiResponse.ok(new PrescriptionPdfResponse(url, expiresAt)));
    }
}
