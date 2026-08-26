package com.vetremoto.audit.repository;

import com.vetremoto.audit.domain.AuditLog;
import com.vetremoto.audit.domain.AuditLogId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

/**
 * {@link JpaSpecificationExecutor}: a listagem filtrada usa {@code Specification}
 * (ver {@code AuditQueryService}) em vez de uma unica query JPQL com o padrao
 * {@code (:param IS NULL OR campo = :param)} — esse padrao faz o driver Postgres
 * falhar com "could not determine data type of parameter" sempre que o filtro
 * correspondente vier nulo (a ocorrencia do parametro no {@code IS NULL} nao tem
 * nenhum outro contexto de tipo na query para o driver inferir). Com Specification,
 * um filtro ausente simplesmente nao vira predicado — nao ha parametro nulo ambiguo.
 */
public interface AuditLogRepository extends JpaRepository<AuditLog, AuditLogId>, JpaSpecificationExecutor<AuditLog> {

    /** {@code id} (UUIDv7) e, na pratica, unico mesmo fora da chave composta completa. */
    @Query("SELECT a FROM AuditLog a WHERE a.id = :id")
    Optional<AuditLog> findByIdOnly(@Param("id") UUID id);
}
