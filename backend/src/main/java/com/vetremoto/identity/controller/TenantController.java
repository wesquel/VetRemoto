package com.vetremoto.identity.controller;

import com.vetremoto.identity.dto.TenantSummaryResponse;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Listagem só-leitura de municípios — não é o CRUD de tenant (criar/editar
 * cadastro de município) que o roadmap explicitamente adia; existe só pra
 * dar ao {@code platform_admin} um jeito de escolher qual tenant gerenciar
 * nas telas de billing (Fase 4D), sem precisar saber o UUID de cor.
 */
@RestController
@RequestMapping("/api/v1/tenants")
@RequiredArgsConstructor
@Tag(name = "Tenants", description = "Listagem de municípios (só leitura)")
public class TenantController {

    private final TenantRepository tenantRepository;

    @GetMapping
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Listar municípios cadastrados")
    public ResponseEntity<ApiResponse<List<TenantSummaryResponse>>> list() {
        var tenants = tenantRepository.findAll().stream().map(TenantSummaryResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(tenants));
    }
}
