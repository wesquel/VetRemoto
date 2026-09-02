package com.vetremoto.teleconsultation.controller;

import com.vetremoto.appointment.dto.AttachmentResponse;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.dto.ConsultationResponse;
import com.vetremoto.teleconsultation.dto.CreateMessageRequest;
import com.vetremoto.teleconsultation.dto.MessageResponse;
import com.vetremoto.teleconsultation.dto.VideoCredentialsResponse;
import com.vetremoto.teleconsultation.service.ConsultationMessageService;
import com.vetremoto.teleconsultation.service.ConsultationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

/** Sessao de teleconsulta — roadmap 4B. {@code {id}} = ID do appointment (ver ConsultationService). */
@RestController
@RequestMapping("/api/v1/consultations")
@RequiredArgsConstructor
@Tag(name = "Consultations", description = "Sessao de video/chat da teleconsulta")
public class ConsultationController {

    private final ConsultationService consultationService;
    private final ConsultationMessageService consultationMessageService;

    @PostMapping("/{appointmentId}/start")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Iniciar sessao de video da teleconsulta")
    public ResponseEntity<ApiResponse<ConsultationResponse>> start(@PathVariable UUID appointmentId) {
        Consultation consultation = consultationService.start(appointmentId);
        return ResponseEntity.ok(ApiResponse.ok(ConsultationResponse.from(consultation)));
    }

    @PostMapping("/{appointmentId}/end")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Encerrar sessao, registrando duracao")
    public ResponseEntity<ApiResponse<ConsultationResponse>> end(@PathVariable UUID appointmentId) {
        Consultation consultation = consultationService.end(appointmentId);
        return ResponseEntity.ok(ApiResponse.ok(ConsultationResponse.from(consultation)));
    }

    @GetMapping("/by-appointment/{appointmentId}")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Resolver a consultation do proprio appointment — unico jeito do cidadao chegar nela")
    public ResponseEntity<ApiResponse<ConsultationResponse>> byAppointment(@PathVariable UUID appointmentId) {
        Consultation consultation = consultationService.getByAppointmentForCurrentActor(appointmentId);
        return ResponseEntity.ok(ApiResponse.ok(ConsultationResponse.from(consultation)));
    }

    @GetMapping("/{appointmentId}/video-credentials")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Credenciais de entrada na sala de video (Chime SDK) — vet designado ou cidadao dono; so com a consulta em andamento")
    public ResponseEntity<ApiResponse<VideoCredentialsResponse>> videoCredentials(@PathVariable UUID appointmentId) {
        return ResponseEntity.ok(ApiResponse.ok(
                VideoCredentialsResponse.from(consultationService.videoCredentials(appointmentId))));
    }

    @GetMapping("/{consultationId}/messages")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Listar mensagens do chat da consulta")
    public ResponseEntity<ApiResponse<List<MessageResponse>>> listMessages(@PathVariable UUID consultationId) {
        return ResponseEntity.ok(ApiResponse.ok(consultationMessageService.listMessages(consultationId)));
    }

    @PostMapping("/{consultationId}/messages")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Enviar mensagem no chat da consulta")
    public ResponseEntity<ApiResponse<MessageResponse>> sendMessage(
            @PathVariable UUID consultationId, @Valid @RequestBody CreateMessageRequest request) {
        MessageResponse message = consultationMessageService.sendMessage(consultationId, request);
        return ResponseEntity.status(201).body(ApiResponse.created(message));
    }

    @GetMapping("/{consultationId}/attachments")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Listar documentos/imagens anexados no chat da consulta")
    public ResponseEntity<ApiResponse<List<AttachmentResponse>>> listAttachments(@PathVariable UUID consultationId) {
        return ResponseEntity.ok(ApiResponse.ok(consultationMessageService.listAttachments(consultationId)));
    }

    @PostMapping(value = "/{consultationId}/attachments", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Anexar documento/imagem no chat da consulta (JPEG/PNG/PDF, ate 5MB)")
    public ResponseEntity<ApiResponse<AttachmentResponse>> uploadAttachment(
            @PathVariable UUID consultationId, @RequestParam("file") MultipartFile file) {
        AttachmentResponse attachment = consultationMessageService.uploadAttachment(consultationId, file);
        return ResponseEntity.status(201).body(ApiResponse.created(attachment));
    }
}
