package com.vetremoto.shared.domain;

/**
 * Taxonomia de donos de arquivo (ENUM nativo do Postgres {@code file_owner_type}).
 * So cresce (novos tipos de entidade que passam a ter anexos), nunca renomeia.
 */
public enum FileOwnerType {
    pet,
    medical_record,
    prescription,
    consultation,
    consumption_report,
    appointment
}
