package com.vetremoto.identity.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Cadastro de um usuario de staff (equipe da prefeitura ou da plataforma) por um admin.
 * Sem fluxo de convite por e-mail (nao ha integracao de e-mail no backend) — o admin
 * define a senha inicial diretamente; o usuario pode trocar depois pelo proprio perfil.
 * Mesmo padrao de {@code CreateVeterinarianRequest}.
 */
public record CreateUserRequest(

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

        @NotBlank(message = "Papel e obrigatorio")
        String roleCode
) {
}
