package com.vetremoto.audit.domain;

/**
 * Taxonomia fechada de acoes de auditoria (ENUM nativo do Postgres {@code audit_action}).
 * Valores nunca sao renomeados — corromperia a interpretacao de eventos ja gravados.
 */
public enum AuditAction {
    read_sensitive,
    write,
    soft_delete,
    hard_delete,
    export,
    break_glass
}
