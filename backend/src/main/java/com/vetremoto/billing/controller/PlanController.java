package com.vetremoto.billing.controller;

import com.vetremoto.billing.dto.CreatePlanRequest;
import com.vetremoto.billing.dto.PlanResponse;
import com.vetremoto.billing.dto.UpdatePlanRequest;
import com.vetremoto.billing.service.PlanService;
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

/** Catalogo de planos — roadmap 4D / {@code vetremoto-api-billing.yaml}. */
@RestController
@RequestMapping("/api/v1/plans")
@RequiredArgsConstructor
@Tag(name = "Plans", description = "Catalogo de planos comerciais")
public class PlanController {

    private final PlanService planService;

    @GetMapping
    @PreAuthorize("hasAnyRole('platform_admin','municipal_manager','municipal_admin')")
    @Operation(summary = "Listar planos (platform_admin ve todos; demais so 'available')")
    public ResponseEntity<ApiResponse<List<PlanResponse>>> list() {
        List<PlanResponse> plans = planService.list().stream().map(PlanResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(plans));
    }

    @PostMapping
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Criar plano")
    public ResponseEntity<ApiResponse<PlanResponse>> create(@Valid @RequestBody CreatePlanRequest request) {
        var plan = planService.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(PlanResponse.from(plan)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('platform_admin')")
    @Operation(summary = "Editar plano")
    public ResponseEntity<ApiResponse<PlanResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UpdatePlanRequest request) {
        var plan = planService.update(id, request);
        return ResponseEntity.ok(ApiResponse.ok(PlanResponse.from(plan)));
    }
}
