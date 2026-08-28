package com.vetremoto.appointment.dto;

import com.vetremoto.identity.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Edicao pela prefeitura — todos os campos opcionais (PATCH parcial, igual {@code UpdatePetRequest}). */
public record UpdateVeterinarianByAdminRequest(

        @Size(max = 255) String fullName,

        @Email(message = "E-mail invalido") String email,

        String phone,

        String crmv,

        List<String> specialties,

        User.UserStatus status
) {
}
