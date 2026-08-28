package com.vetremoto.identity.controller;

import com.vetremoto.identity.dto.PermissionMatrixEntry;
import com.vetremoto.identity.dto.RolePermissionsResponse;
import com.vetremoto.identity.dto.RoleResponse;
import com.vetremoto.identity.repository.RoleRepository;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Catalogo de papeis e matriz de permissoes — dado de referencia global
 * (semeado por {@code V11__Seed_Roles_And_Permissions.sql}), sempre so leitura.
 */
@RestController
@RequestMapping("/api/v1/roles")
@RequiredArgsConstructor
@Tag(name = "Roles", description = "Catalogo de papeis e matriz de permissoes")
public class RoleController {

    private final RoleRepository roleRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Listar o catalogo de papeis", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<RoleResponse>>> list() {
        var roles = roleRepository.findAll().stream().map(RoleResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(roles));
    }

    @GetMapping("/{id}/permissions")
    @PreAuthorize("hasAnyRole('municipal_admin','municipal_manager','platform_admin')")
    @Operation(summary = "Matriz de permissoes de um papel", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<RolePermissionsResponse>> permissions(@PathVariable UUID id) {
        var role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Papel", id));

        List<PermissionMatrixEntry> entries = roleRepository.findPermissionMatrix(id).stream()
                .map(row -> new PermissionMatrixEntry(
                        row.getCode(), row.getDescription(),
                        Boolean.TRUE.equals(row.getCanRead()),
                        Boolean.TRUE.equals(row.getCanWrite()),
                        Boolean.TRUE.equals(row.getCanDelete()),
                        Boolean.TRUE.equals(row.getCanExport())))
                .toList();

        return ResponseEntity.ok(ApiResponse.ok(new RolePermissionsResponse(role.getCode(), entries)));
    }
}
