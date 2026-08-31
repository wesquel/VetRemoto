package com.vetremoto.billing.controller;

import com.vetremoto.billing.domain.Invoice;
import com.vetremoto.billing.dto.*;
import com.vetremoto.billing.service.ContractService;
import com.vetremoto.billing.service.InvoiceService;
import com.vetremoto.billing.service.UsageService;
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

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Contratos, uso e faturas por municipio — roadmap 4D / {@code vetremoto-api-billing.yaml}. */
@RestController
@RequestMapping("/api/v1/tenants/{tenantId}")
@RequiredArgsConstructor
@Tag(name = "TenantBilling", description = "Contratos, uso e faturas do municipio")
public class TenantBillingController {

    private final ContractService contractService;
    private final UsageService usageService;
    private final InvoiceService invoiceService;

    @GetMapping("/contracts")
    @PreAuthorize("hasAnyRole('platform_admin','municipal_manager','municipal_admin')")
    @Operation(summary = "Historico de contratos do municipio")
    public ResponseEntity<ApiResponse<List<ContractResponse>>> contracts(@PathVariable UUID tenantId) {
        var contracts = contractService.history(tenantId).stream().map(ContractResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(contracts));
    }

    @PostMapping("/contracts")
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Criar contrato (encerra o anterior)")
    public ResponseEntity<ApiResponse<ContractResponse>> createContract(
            @PathVariable UUID tenantId, @Valid @RequestBody CreateContractRequest request) {
        var contract = contractService.createOrChangePlan(tenantId, request);
        return ResponseEntity.status(201).body(ApiResponse.created(ContractResponse.from(contract)));
    }

    @PatchMapping("/contracts/current")
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Upgrade/downgrade do contrato atual")
    public ResponseEntity<ApiResponse<ContractResponse>> changeCurrentContract(
            @PathVariable UUID tenantId, @Valid @RequestBody CreateContractRequest request) {
        var contract = contractService.upgradeOrDowngrade(tenantId, request.planId(), request.contractedLives());
        return ResponseEntity.ok(ApiResponse.ok(ContractResponse.from(contract)));
    }

    @GetMapping("/usage")
    @PreAuthorize("hasAnyRole('platform_admin','municipal_manager','municipal_admin')")
    @Operation(summary = "Snapshot de uso do mes corrente")
    public ResponseEntity<ApiResponse<UsageSnapshotResponse>> usage(@PathVariable UUID tenantId) {
        var snapshot = usageService.getSnapshot(tenantId, LocalDate.now());
        return ResponseEntity.ok(ApiResponse.ok(UsageSnapshotResponse.from(snapshot)));
    }

    @GetMapping("/usage/history")
    @PreAuthorize("hasAnyRole('platform_admin','municipal_manager','municipal_admin')")
    @Operation(summary = "Historico mensal de uso")
    public ResponseEntity<ApiResponse<List<UsageSnapshotResponse>>> usageHistory(@PathVariable UUID tenantId) {
        var history = usageService.history(tenantId).stream().map(UsageSnapshotResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(history));
    }

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyRole('platform_admin','municipal_manager','municipal_admin')")
    @Operation(summary = "Listar faturas do municipio")
    public ResponseEntity<PageResponse<InvoiceResponse>> invoices(
            @PathVariable UUID tenantId,
            @PageableDefault(sort = "dueDate", direction = Sort.Direction.ASC) Pageable pageable) {
        var page = invoiceService.list(tenantId, pageable).map(InvoiceResponse::from);
        return ResponseEntity.ok(PageResponse.from(page));
    }

    @PatchMapping("/invoices/{invoiceId}/status")
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Marcar fatura como paga/vencida/cancelada")
    public ResponseEntity<ApiResponse<InvoiceResponse>> updateInvoiceStatus(
            @PathVariable UUID tenantId, @PathVariable UUID invoiceId,
            @Valid @RequestBody UpdateInvoiceStatusRequest request) {
        Invoice invoice = invoiceService.updateStatus(invoiceId, request.status());
        return ResponseEntity.ok(ApiResponse.ok(InvoiceResponse.from(invoice)));
    }
}
