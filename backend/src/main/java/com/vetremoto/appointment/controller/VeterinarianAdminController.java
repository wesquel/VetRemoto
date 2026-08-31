package com.vetremoto.appointment.controller;

import com.vetremoto.appointment.domain.Veterinarian;
import com.vetremoto.appointment.dto.CreateVeterinarianRequest;
import com.vetremoto.appointment.dto.UpdateVeterinarianByAdminRequest;
import com.vetremoto.appointment.dto.UpdateVeterinarianSelfRequest;
import com.vetremoto.appointment.dto.VeterinarianAdminResponse;
import com.vetremoto.appointment.dto.VeterinarianSelfResponse;
import com.vetremoto.appointment.service.VeterinarianAdminService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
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

import java.util.UUID;

/**
 * Cadastro de veterinarios pela prefeitura + auto-edicao limitada do proprio vet.
 * {@code /me} sempre antes de {@code /{id}} na leitura do codigo por clareza —
 * Spring resolve segmentos estaticos antes de path variables, sem colisao real.
 */
@RestController
@RequestMapping("/api/v1/veterinarians")
@RequiredArgsConstructor
@Tag(name = "Veterinarians", description = "Cadastro e perfil profissional de veterinarios")
public class VeterinarianAdminController {

    private final VeterinarianAdminService veterinarianAdminService;

    @PostMapping
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager')")
    @Operation(summary = "Cadastrar um veterinario (cria login + perfil profissional)")
    public ResponseEntity<ApiResponse<VeterinarianAdminResponse>> create(
            @Valid @RequestBody CreateVeterinarianRequest request) {
        Veterinarian vet = veterinarianAdminService.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(toAdminResponse(vet)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager')")
    @Operation(summary = "Listar veterinarios do municipio")
    public ResponseEntity<PageResponse<VeterinarianAdminResponse>> list(
            @PageableDefault(sort = "fullName", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<Veterinarian> page = veterinarianAdminService.listForTenant(pageable);
        return ResponseEntity.ok(PageResponse.from(page.map(this::toAdminResponse)));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Ver o proprio perfil profissional")
    public ResponseEntity<ApiResponse<VeterinarianSelfResponse>> me() {
        return ResponseEntity.ok(ApiResponse.ok(veterinarianAdminService.getSelf()));
    }

    @PatchMapping("/me")
    @PreAuthorize("hasRole('veterinarian')")
    @Operation(summary = "Editar telefone/disponibilidade do proprio perfil")
    public ResponseEntity<ApiResponse<VeterinarianSelfResponse>> updateMe(
            @Valid @RequestBody UpdateVeterinarianSelfRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(veterinarianAdminService.updateSelf(request)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager')")
    @Operation(summary = "Detalhar um veterinario")
    public ResponseEntity<ApiResponse<VeterinarianAdminResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(toAdminResponse(veterinarianAdminService.getById(id))));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager')")
    @Operation(summary = "Editar um veterinario (nome, e-mail, telefone, CRMV, especialidades, status)")
    public ResponseEntity<ApiResponse<VeterinarianAdminResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UpdateVeterinarianByAdminRequest request) {
        Veterinarian vet = veterinarianAdminService.updateByAdmin(id, request);
        return ResponseEntity.ok(ApiResponse.ok(toAdminResponse(vet)));
    }

    private VeterinarianAdminResponse toAdminResponse(Veterinarian vet) {
        return VeterinarianAdminResponse.from(vet, veterinarianAdminService.userFor(vet));
    }
}
