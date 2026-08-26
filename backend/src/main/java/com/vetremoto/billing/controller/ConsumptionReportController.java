package com.vetremoto.billing.controller;

import com.vetremoto.billing.dto.ConsumptionReportResponse;
import com.vetremoto.billing.dto.CreateConsumptionReportRequest;
import com.vetremoto.billing.service.ConsumptionReportService;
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

/** Relatorios de consumo — roadmap 4D. */
@RestController
@RequestMapping("/api/v1/tenants/{tenantId}/consumption-reports")
@RequiredArgsConstructor
@Tag(name = "ConsumptionReports", description = "Relatorios de consumo por municipio")
public class ConsumptionReportController {

    private final ConsumptionReportService consumptionReportService;

    @PostMapping
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Gerar relatorio de consumo (sincrono nesta fase — sem Lambda)")
    public ResponseEntity<ApiResponse<List<ConsumptionReportResponse>>> generate(
            @PathVariable UUID tenantId, @Valid @RequestBody CreateConsumptionReportRequest request) {
        var reports = consumptionReportService.generateBatch(request.period(), List.of(tenantId)).stream()
                .map(ConsumptionReportResponse::from)
                .toList();
        return ResponseEntity.status(202).body(ApiResponse.ok(reports));
    }
}
