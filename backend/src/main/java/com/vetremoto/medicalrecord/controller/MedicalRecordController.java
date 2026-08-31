package com.vetremoto.medicalrecord.controller;

import com.vetremoto.medicalrecord.domain.MedicalRecord;
import com.vetremoto.medicalrecord.dto.CreateMedicalRecordRequest;
import com.vetremoto.medicalrecord.dto.MedicalRecordResponse;
import com.vetremoto.medicalrecord.dto.MedicalRecordSummary;
import com.vetremoto.medicalrecord.dto.UpdateMedicalRecordRequest;
import com.vetremoto.medicalrecord.service.MedicalRecordService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Prontuario clinico — roadmap 4C / {@code vetremoto-api-prontuario.yaml}. */
@RestController
@RequiredArgsConstructor
@Tag(name = "MedicalRecords", description = "Prontuario clinico")
public class MedicalRecordController {

    private final MedicalRecordService medicalRecordService;

    @PostMapping("/api/v1/medical-records")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Criar prontuario (um por consultation_id)")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> create(
            @Valid @RequestBody CreateMedicalRecordRequest request) {
        MedicalRecord record = medicalRecordService.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(MedicalRecordResponse.from(record)));
    }

    @GetMapping("/api/v1/medical-records/{id}")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Detalhar prontuario (gera auditoria read_sensitive)")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> getById(@PathVariable UUID id) {
        MedicalRecord record = medicalRecordService.getByIdWithAudit(id);
        return ResponseEntity.ok(ApiResponse.ok(MedicalRecordResponse.from(record)));
    }

    @GetMapping("/api/v1/medical-records/by-consultation/{consultationId}")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Resolver o prontuario de uma consultation (recuperacao apos F5 no meio do atendimento)")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> getByConsultation(@PathVariable UUID consultationId) {
        MedicalRecord record = medicalRecordService.getByConsultationForCurrentActor(consultationId);
        return ResponseEntity.ok(ApiResponse.ok(MedicalRecordResponse.from(record)));
    }

    @PatchMapping("/api/v1/medical-records/{id}")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Atualizar prontuario (auto-save incremental)")
    public ResponseEntity<ApiResponse<MedicalRecordResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UpdateMedicalRecordRequest request) {
        MedicalRecord record = medicalRecordService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok(MedicalRecordResponse.from(record)));
    }

    @GetMapping("/api/v1/pets/{petId}/medical-records")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Timeline do historico clinico do pet")
    public ResponseEntity<PageResponse<MedicalRecordSummary>> timeline(
            @PathVariable UUID petId,
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        var page = medicalRecordService.getPetTimeline(petId, pageable).map(MedicalRecordSummary::from);
        return ResponseEntity.ok(PageResponse.from(page));
    }
}
