package com.vetremoto.shared.util;

import com.github.f4b6a3.uuid.UuidCreator;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.id.IdentifierGenerator;

import java.util.UUID;

/**
 * Gerador de chave primaria UUIDv7 para o Hibernate.
 *
 * <p>Registrado como {@code @GenericGenerator(name = "uuidv7")} no {@link com.vetremoto.shared.domain.BaseEntity}
 * e aplicado automaticamente a todas as entidades que o extendem.</p>
 *
 * <h3>Por que UUIDv7 e nao UUIDv4 ({@code gen_random_uuid()})?</h3>
 * <p>UUIDv4 e completamente aleatorio — insercoes em tabelas de alto volume
 * ({@code audit_logs}, {@code appointments}, {@code usage_events}) causam
 * fragmentacao severa no indice B-Tree da PK (cada INSERT cai em uma posicao
 * aleatoria da arvore, gerando page splits e pior localidade de I/O no RDS).</p>
 *
 * <p>UUIDv7 (RFC 9562) tem os primeiros 48 bits como timestamp em milissegundos,
 * tornando a escrita essencialmente sequencial — mesmo beneficio de um BIGSERIAL
 * em termos de localidade de indice, sem abrir mao das vantagens do UUID
 * (nao enumeravel, gerado sem round-trip ao banco, seguro para merge de ambientes).</p>
 *
 * <p>Ref: modelo-de-dados secao 0.1a.</p>
 */
public class IdGenerator implements IdentifierGenerator {

    @Override
    public Object generate(SharedSessionContractImplementor session, Object object) {
        return UuidCreator.getTimeOrderedEpoch();  // UUIDv7
    }

    /**
     * Utilitario estatico para gerar UUIDs v7 fora do contexto do Hibernate
     * (ex: testes, DTOs de resposta criados manualmente).
     */
    public static UUID newId() {
        return UuidCreator.getTimeOrderedEpoch();
    }
}
