package com.vetremoto.pets.domain;

import com.vetremoto.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/**
 * Perfil de tutor de pet, vinculado a um usuario e a um municipio (tenant).
 *
 * <p>Nao ha endpoint de cadastro de tutor no MVP — o registro e criado sob demanda
 * (lazy) pelo {@code PetService} na primeira vez que o cidadao autenticado cria
 * um pet (ver {@link com.vetremoto.pets.service.PetService}).</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "tutors")
public class Tutor extends BaseEntity {

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "cpf")
    private String cpf;

    @Column(name = "phone")
    private String phone;

    @Column(name = "address")
    private String address;

    @Column(name = "consent_version")
    private String consentVersion;
}
