package com.vetremoto.lgpd.controller;

import com.vetremoto.lgpd.dto.CreateDataSubjectRequestRequest;
import com.vetremoto.lgpd.dto.DataSubjectRequestResponse;
import com.vetremoto.lgpd.dto.UpdateDataSubjectRequestRequest;
import com.vetremoto.lgpd.service.DataSubjectRequestService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import com.vetremoto.shared.security.SecurityUtils;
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

/** Exercicio de direitos LGPD — roadmap 4E. */
@RestController
@RequestMapping("/api/v1/data-subject-requests")
@RequiredArgsConstructor
@Tag(name = "DataSubjectRequests", description = "Exercicio de direitos do titular (LGPD)")
public class DataSubjectRequestController {

    private final DataSubjectRequestService service;

    @PostMapping
    @Operation(summary = "Abrir solicitacao (acesso/correcao/portabilidade/eliminacao)")
    public ResponseEntity<ApiResponse<DataSubjectRequestResponse>> create(
            @Valid @RequestBody CreateDataSubjectRequestRequest request) {
        var dsr = service.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(DataSubjectRequestResponse.from(dsr)));
    }

    @GetMapping
    @Operation(summary = "Listar solicitacoes (citizen: as proprias; municipal_admin/platform_admin: fila do tenant)")
    public ResponseEntity<PageResponse<DataSubjectRequestResponse>> list(
            @PageableDefault(sort = "createdAt", direction = Sort.Direction.ASC) Pageable pageable) {
        boolean isStaff = SecurityUtils.hasRole("municipal_admin") || SecurityUtils.hasRole("platform_admin");
        var records = isStaff ? service.listForTenantStaff(pageable) : service.listMine(pageable);
        var page = records.map(DataSubjectRequestResponse::from);
        return ResponseEntity.ok(PageResponse.from(page));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhar solicitacao")
    public ResponseEntity<ApiResponse<DataSubjectRequestResponse>> getById(@PathVariable UUID id) {
        var dsr = service.getById(id);
        return ResponseEntity.ok(ApiResponse.ok(DataSubjectRequestResponse.from(dsr)));
    }

    @PatchMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('municipal_admin','platform_admin')")
    @Operation(summary = "Resolver solicitacao (gera auditoria obrigatoria)")
    public ResponseEntity<ApiResponse<DataSubjectRequestResponse>> resolve(
            @PathVariable UUID id, @Valid @RequestBody UpdateDataSubjectRequestRequest request) {
        var dsr = service.resolve(id, request);
        return ResponseEntity.ok(ApiResponse.ok(DataSubjectRequestResponse.from(dsr)));
    }
}
