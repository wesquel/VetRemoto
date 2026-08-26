package com.vetremoto.shared.exception;

/**
 * Contexto de tenant ausente ou invalido na requisicao.
 * Lancada pelo TenantFilter quando o JWT nao contem um tenant_id valido
 * para papeis que exigem escopo de tenant (ex: citizen, veterinarian).
 * Resulta em HTTP 401 via GlobalExceptionHandler.
 */
public class TenantContextException extends RuntimeException {
    public TenantContextException(String message) {
        super(message);
    }
}
