package com.vetremoto.identity.repository;

import com.vetremoto.identity.domain.Tenant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TenantRepository extends JpaRepository<Tenant, UUID> {

    /**
     * Resolve o tenant pelo slug (subdominio/URL).
     * Usado no endpoint de login para identificar o municipio do cidadao.
     * Ex.: slug "joaopessoa" -> tenant da Prefeitura de Joao Pessoa.
     */
    Optional<Tenant> findBySlug(String slug);

    boolean existsBySlug(String slug);
}
