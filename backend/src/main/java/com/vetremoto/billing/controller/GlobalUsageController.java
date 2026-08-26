package com.vetremoto.billing.controller;

import com.vetremoto.billing.dto.GlobalUsageResponse;
import com.vetremoto.billing.service.UsageService;
import com.vetremoto.shared.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Agregado global de uso — roadmap 4D, exclusivo de {@code platform_admin}. */
@RestController
@RequestMapping("/api/v1/usage")
@RequiredArgsConstructor
@Tag(name = "GlobalUsage", description = "Agregado de uso de todos os municipios")
public class GlobalUsageController {

    private final UsageService usageService;

    @GetMapping("/global")
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Agregado global de vidas ativas e MRR estimado")
    public ResponseEntity<ApiResponse<GlobalUsageResponse>> global() {
        return ResponseEntity.ok(ApiResponse.ok(usageService.globalUsage()));
    }
}
