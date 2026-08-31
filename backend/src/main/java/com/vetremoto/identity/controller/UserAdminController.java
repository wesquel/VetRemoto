package com.vetremoto.identity.controller;

import com.vetremoto.identity.dto.CreateUserRequest;
import com.vetremoto.identity.dto.GrantRoleRequest;
import com.vetremoto.identity.dto.UpdateUserStatusRequest;
import com.vetremoto.identity.dto.UserAdminResponse;
import com.vetremoto.identity.service.UserAdminService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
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
 * Gestao de contas de usuario (staff) do tenant — cadastro, status e papeis.
 * Mesmo padrao de {@code VeterinarianAdminController}: municipal_admin/
 * municipal_manager cadastram diretamente com senha inicial (sem convite por
 * e-mail — nao ha integracao de e-mail no backend). platform_admin gerencia
 * staff de escopo global (support/auditor/platform_admin) pelas mesmas rotas.
 *
 * <p>Tambem concentra recuperacao de MFA (destravar um usuario sem o codigo).</p>
 */
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "UserAdmin", description = "Gestao administrativa de contas de usuario")
public class UserAdminController {

    private final UserAdminService userAdminService;

    @GetMapping
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Listar usuarios (proprio tenant; platform_admin pode filtrar por tenant_id)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<PageResponse<UserAdminResponse>> list(
            @RequestParam(required = false) UUID tenantId,
            @PageableDefault(sort = "fullName", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<UserAdminResponse> page = userAdminService.list(pageable, tenantId);
        return ResponseEntity.ok(PageResponse.from(page));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Cadastrar um usuario (cria login + concede o papel inicial)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserAdminResponse>> create(@Valid @RequestBody CreateUserRequest request) {
        UserAdminResponse user = userAdminService.create(request);
        return ResponseEntity.status(201).body(ApiResponse.created(user));
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Detalhar um usuario", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserAdminResponse>> getById(@PathVariable UUID userId) {
        return ResponseEntity.ok(ApiResponse.ok(userAdminService.getById(userId)));
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Ativar/suspender/inativar um usuario", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserAdminResponse>> updateStatus(
            @PathVariable UUID userId, @Valid @RequestBody UpdateUserStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(userAdminService.updateStatus(userId, request.status())));
    }

    @PostMapping("/{userId}/roles")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Conceder um papel adicional a um usuario", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserAdminResponse>> grantRole(
            @PathVariable UUID userId, @Valid @RequestBody GrantRoleRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(userAdminService.grantRole(userId, request.roleCode())));
    }

    @DeleteMapping("/{userId}/roles/{roleId}")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Revogar um papel de um usuario", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<UserAdminResponse>> revokeRole(
            @PathVariable UUID userId, @PathVariable UUID roleId) {
        return ResponseEntity.ok(ApiResponse.ok(userAdminService.revokeRole(userId, roleId)));
    }

    @PostMapping("/{userId}/mfa/disable")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Desativar o MFA de um usuario do tenant (recuperacao, sem exigir o codigo)",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> disableMfa(@PathVariable UUID userId) {
        userAdminService.disableMfaForUser(userId);
        return ResponseEntity.ok(ApiResponse.noContent());
    }
}
