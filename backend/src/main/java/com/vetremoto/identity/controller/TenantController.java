package com.vetremoto.identity.controller;

import com.vetremoto.identity.dto.CreateTenantRequest;
import com.vetremoto.identity.dto.TenantResponse;
import com.vetremoto.identity.dto.TenantSummaryResponse;
import com.vetremoto.identity.dto.UpdateTenantRequest;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.service.TenantService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Cadastro de municípios (tenants) — exclusivo `platform_admin`. */
@RestController
@RequestMapping("/api/v1/tenants")
@RequiredArgsConstructor
@PreAuthorize("hasRole('platform_admin')")
@Tag(name = "Tenants", description = "Cadastro de municípios")
public class TenantController {

    private final TenantRepository tenantRepository;
    private final TenantService tenantService;

    @GetMapping
    @Operation(summary = "Listar municípios cadastrados (resumo, para seletores)")
    public ResponseEntity<ApiResponse<List<TenantSummaryResponse>>> list() {
        var tenants = tenantRepository.findAll().stream().map(TenantSummaryResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(tenants));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhar um município")
    public ResponseEntity<ApiResponse<TenantResponse>> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(TenantResponse.from(tenantService.getById(id))));
    }

    @PostMapping
    @Operation(summary = "Cadastrar um novo município")
    public ResponseEntity<ApiResponse<TenantResponse>> create(@Valid @RequestBody CreateTenantRequest request) {
        var tenant = tenantService.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(TenantResponse.from(tenant)));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Editar um município (nome, CNPJ, status, responsável)")
    public ResponseEntity<ApiResponse<TenantResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UpdateTenantRequest request) {
        var tenant = tenantService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok(TenantResponse.from(tenant)));
    }
}
