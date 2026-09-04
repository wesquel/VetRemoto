package com.vetremoto.appointment.controller;

import com.vetremoto.appointment.domain.Appointment;
import com.vetremoto.appointment.dto.AppointmentResponse;
import com.vetremoto.appointment.dto.AttachmentResponse;
import com.vetremoto.appointment.dto.CreateAppointmentRequest;
import com.vetremoto.appointment.dto.PatientSummary;
import com.vetremoto.appointment.dto.QueueStatusResponse;
import com.vetremoto.appointment.dto.UpdateAppointmentStatusRequest;
import com.vetremoto.appointment.service.AppointmentService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import com.vetremoto.shared.security.SecurityUtils;
import com.vetremoto.teleconsultation.service.ConsultationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

/** Endpoints de Triagem & Agendamento — roadmap 4B / {@code vetremoto-api-triagem-agendamento.yaml}. */
@RestController
@RequestMapping("/api/v1/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointments", description = "Triagem, agendamento e fila de atendimento")
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final ConsultationService consultationService;

    @PostMapping
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Criar solicitacao de atendimento")
    public ResponseEntity<ApiResponse<AppointmentResponse>> create(
            @Valid @RequestBody CreateAppointmentRequest request) {
        Appointment appointment = appointmentService.createAppointment(request);
        return ResponseEntity.status(201).body(ApiResponse.created(AppointmentResponse.from(appointment)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Listar atendimentos (escopo depende do papel do ator)")
    public ResponseEntity<PageResponse<AppointmentResponse>> list(
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<Appointment> page;
        if (SecurityUtils.hasRole("citizen")) {
            page = appointmentService.listForCurrentCitizen(pageable);
        } else if (SecurityUtils.hasRole("veterinarian")) {
            page = appointmentService.listForCurrentVeterinarian(pageable);
        } else {
            page = appointmentService.listForTenantStaff(pageable);
        }
        return ResponseEntity.ok(PageResponse.from(page.map(AppointmentResponse::from)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Detalhar atendimento")
    public ResponseEntity<ApiResponse<AppointmentResponse>> getById(@PathVariable UUID id) {
        Appointment appointment = appointmentService.getAppointmentForCurrentActor(id);
        return ResponseEntity.ok(ApiResponse.ok(AppointmentResponse.from(appointment)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Transicionar status do atendimento")
    public ResponseEntity<ApiResponse<AppointmentResponse>> updateStatus(
            @PathVariable UUID id, @Valid @RequestBody UpdateAppointmentStatusRequest request) {
        // Garante que o ator enxerga/possui o atendimento antes de mudar o estado.
        appointmentService.getAppointmentForCurrentActor(id);
        Appointment appointment = appointmentService.updateStatus(id, request.status());
        return ResponseEntity.ok(ApiResponse.ok(AppointmentResponse.from(appointment)));
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Veterinario reivindica um atendimento da fila")
    public ResponseEntity<ApiResponse<AppointmentResponse>> assign(@PathVariable UUID id) {
        Appointment appointment = appointmentService.claimForCurrentVet(id);
        return ResponseEntity.ok(ApiResponse.ok(AppointmentResponse.from(appointment)));
    }

    @PostMapping("/queue/call-next")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Chamar o proximo da fila de demanda (FIFO) — entra em awaiting_citizen")
    public ResponseEntity<ApiResponse<AppointmentResponse>> callNext() {
        Appointment appointment = appointmentService.callNextInQueue();
        return ResponseEntity.ok(ApiResponse.ok(AppointmentResponse.from(appointment)));
    }

    @PostMapping("/{id}/join")
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Cidadao entra no atendimento depois de ser chamado (awaiting_citizen -> in_progress)")
    public ResponseEntity<ApiResponse<AppointmentResponse>> join(@PathVariable UUID id) {
        consultationService.citizenJoin(id);
        Appointment appointment = appointmentService.getAppointmentForCurrentActor(id);
        return ResponseEntity.ok(ApiResponse.ok(AppointmentResponse.from(appointment)));
    }

    @GetMapping("/{id}/queue-status")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Situacao na fila: posicao, pessoas a frente, ETA, vets disponiveis")
    public ResponseEntity<ApiResponse<QueueStatusResponse>> queueStatus(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(appointmentService.getQueueStatus(id)));
    }

    @PostMapping(value = "/{id}/attachments", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Anexar documento/imagem ao pedido de atendimento (JPEG/PNG/PDF, ate 5MB)")
    public ResponseEntity<ApiResponse<AttachmentResponse>> uploadAttachment(
            @PathVariable UUID id, @RequestParam("file") MultipartFile file) {
        AttachmentResponse attachment = appointmentService.uploadAttachment(id, file);
        return ResponseEntity.status(201).body(ApiResponse.created(attachment));
    }

    @GetMapping("/{id}/attachments")
    @PreAuthorize("hasAnyRole('citizen','veterinarian','municipal_admin','platform_admin')")
    @Operation(summary = "Listar documentos/imagens anexados ao atendimento")
    public ResponseEntity<ApiResponse<List<AttachmentResponse>>> listAttachments(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(appointmentService.listAttachments(id)));
    }

    @GetMapping("/me/patients")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Listar pacientes (pets) com quem o veterinario atual ja teve atendimento")
    public ResponseEntity<ApiResponse<List<PatientSummary>>> myPatients() {
        return ResponseEntity.ok(ApiResponse.ok(appointmentService.listPatientsForCurrentVet()));
    }
}
