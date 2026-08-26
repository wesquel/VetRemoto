package com.vetremoto.pets.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.PetSpecies;
import com.vetremoto.pets.domain.PetStatus;
import com.vetremoto.shared.integration.FileStorageService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record PetResponse(
        UUID id,
        UUID tutorId,
        String name,
        PetSpecies species,
        String breed,
        String sex,
        LocalDate birthDateApprox,
        BigDecimal weightKg,
        String size,
        String microchip,
        PetStatus status,
        String photoUrl,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static PetResponse from(Pet pet, FileStorageService fileStorageService) {
        String photoUrl = pet.getPhotoS3Key() != null
                ? fileStorageService.generateSignedUrl(pet.getPhotoS3Key())
                : null;

        return new PetResponse(
                pet.getId(),
                pet.getTutorId(),
                pet.getName(),
                pet.getSpecies(),
                pet.getBreed(),
                pet.getSex(),
                pet.getBirthDateApprox(),
                pet.getWeightKg(),
                pet.getSize(),
                pet.getMicrochip(),
                pet.getStatus(),
                photoUrl,
                pet.getCreatedAt(),
                pet.getUpdatedAt()
        );
    }
}
