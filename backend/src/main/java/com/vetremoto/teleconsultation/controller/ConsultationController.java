package com.vetremoto.teleconsultation.controller;

import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.dto.ConsultationResponse;
import com.vetremoto.teleconsultation.service.ConsultationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Sessao de teleconsulta — roadmap 4B. {@code {id}} = ID do appointment (ver ConsultationService). */
@RestController
@RequestMapping("/api/v1/consultations")
@RequiredArgsConstructor
@Tag(name = "Consultations", description = "Sessao de video/chat da teleconsulta")
public class ConsultationController {

    private final ConsultationService consultationService;

    @PostMapping("/{appointmentId}/start")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Iniciar sessao de video da teleconsulta")
    public ResponseEntity<ApiResponse<ConsultationResponse>> start(@PathVariable UUID appointmentId) {
        Consultation consultation = consultationService.start(appointmentId);
        return ResponseEntity.ok(ApiResponse.ok(ConsultationResponse.from(consultation, null)));
    }

    @PostMapping("/{appointmentId}/end")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Encerrar sessao, registrando duracao")
    public ResponseEntity<ApiResponse<ConsultationResponse>> end(@PathVariable UUID appointmentId) {
        Consultation consultation = consultationService.end(appointmentId);
        return ResponseEntity.ok(ApiResponse.ok(ConsultationResponse.from(consultation, null)));
    }
}
