package com.vetremoto.appointment.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Cadastro de um veterinario pela prefeitura ({@code municipal_admin}/{@code municipal_manager}).
 * Sem fluxo de convite por e-mail (nao ha integracao de e-mail no backend) — a prefeitura
 * define a senha inicial diretamente; o vet pode trocar depois pelo proprio perfil.
 */
public record CreateVeterinarianRequest(

        @NotBlank(message = "Nome e obrigatorio")
        @Size(max = 255)
        String fullName,

        @NotBlank(message = "E-mail e obrigatorio")
        @Email(message = "E-mail invalido")
        String email,

        String phone,

        @NotBlank(message = "Senha e obrigatoria")
        @Size(min = 8, message = "Senha deve ter ao menos 8 caracteres")
        String password,

        @NotBlank(message = "CRMV e obrigatorio")
        String crmv,

        List<String> specialties
) {
}
