package com.vetremoto.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Recurso nao encontrado (HTTP 404).
 * Lancada quando uma entidade nao existe ou nao pertence ao tenant autenticado
 * (retornamos 404 em vez de 403 para nao vazar existencia de recursos de outros tenants).
 */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
    public ResourceNotFoundException(String resourceType, Object id) {
        super(resourceType + " nao encontrado(a): " + id);
    }
}
