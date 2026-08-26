package com.vetremoto.pets.dto;

import com.vetremoto.pets.domain.PetSpecies;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreatePetRequest(

        @NotBlank @Size(max = 100) String name,

        @NotNull PetSpecies species,

        @Size(max = 100) String breed,

        @Pattern(regexp = "male|female|unknown", message = "sex deve ser male, female ou unknown")
        String sex,

        LocalDate birthDateApprox,

        @DecimalMin("0") @DecimalMax("120") BigDecimal weightKg,

        @Pattern(regexp = "pequeno|medio|grande", message = "size deve ser pequeno, medio ou grande")
        String size,

        @Size(max = 40) String microchip
) {
}
