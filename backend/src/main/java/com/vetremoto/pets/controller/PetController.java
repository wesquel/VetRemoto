package com.vetremoto.pets.controller;

import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.dto.CreatePetRequest;
import com.vetremoto.pets.dto.PetDuplicateSuspectedResponse;
import com.vetremoto.pets.dto.PetResponse;
import com.vetremoto.pets.dto.UpdatePetRequest;
import com.vetremoto.pets.service.PetDuplicateSuspectedException;
import com.vetremoto.pets.service.PetService;
import com.vetremoto.shared.dto.ApiResponse;
import com.vetremoto.shared.dto.PageResponse;
import com.vetremoto.shared.integration.FileStorageService;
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
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

/**
 * Endpoints de Pets — conforme roadmap 4A / {@code vetremoto-api-pets.yaml}.
 *
 * <p>Escopo desta fase: apenas o fluxo do cidadao (dono do pet). O acesso de
 * veterinario a um pet especifico (via atendimento vinculado) e adicionado junto
 * com o modulo de Triagem/Agendamento (4B), que e a fonte da relacao pet↔vet.</p>
 */
@RestController
@RequestMapping("/api/v1/pets")
@RequiredArgsConstructor
@Tag(name = "Pets", description = "Cadastro de pets do tutor")
public class PetController {

    private final PetService petService;
    private final FileStorageService fileStorageService;

    @PostMapping
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Cadastrar pet")
    public ResponseEntity<?> createPet(@Valid @RequestBody CreatePetRequest request) {
        try {
            Pet pet = petService.createPet(request);
            return ResponseEntity.status(201).body(ApiResponse.created(toResponse(pet)));
        } catch (PetDuplicateSuspectedException e) {
            List<PetResponse> candidates = e.getCandidates().stream().map(this::toResponse).toList();
            return ResponseEntity.status(409).body(new PetDuplicateSuspectedResponse(e.getMessage(), candidates));
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Listar pets do tutor autenticado")
    public ResponseEntity<PageResponse<PetResponse>> listPets(
            @PageableDefault(sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<PetResponse> page = petService.listMyPets(pageable).map(this::toResponse);
        return ResponseEntity.ok(PageResponse.from(page));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('citizen','veterinarian')")
    @Operation(summary = "Detalhar pet (tutor dono ou veterinario com atendimento vinculado)")
    public ResponseEntity<ApiResponse<PetResponse>> getPet(@PathVariable UUID id) {
        Pet pet = petService.getPetForCurrentActor(id);
        return ResponseEntity.ok(ApiResponse.ok(toResponse(pet)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Atualizar pet parcialmente")
    public ResponseEntity<ApiResponse<PetResponse>> updatePet(
            @PathVariable UUID id, @Valid @RequestBody UpdatePetRequest request) {
        Pet pet = petService.updatePet(id, request);
        return ResponseEntity.ok(ApiResponse.ok(toResponse(pet)));
    }

    @PostMapping(value = "/{id}/photo", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Upload da foto do pet (JPEG/PNG, ate 5MB)")
    public ResponseEntity<ApiResponse<PetResponse>> uploadPhoto(
            @PathVariable UUID id, @RequestParam("file") MultipartFile file) {
        Pet pet = petService.uploadPhoto(id, file);
        return ResponseEntity.ok(ApiResponse.ok(toResponse(pet)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('citizen')")
    @Operation(summary = "Inativar pet (soft-delete)")
    public ResponseEntity<ApiResponse<Void>> deletePet(@PathVariable UUID id) {
        petService.deactivatePet(id);
        return ResponseEntity.ok(ApiResponse.noContent());
    }

    private PetResponse toResponse(Pet pet) {
        return PetResponse.from(pet, fileStorageService);
    }
}
