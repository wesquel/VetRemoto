package com.vetremoto.shared.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;

import java.time.OffsetDateTime;

/**
 * Envelope padrao de resposta da API VetRemoto.
 *
 * <p>Toda resposta de sucesso retorna este envelope, garantindo
 * consistencia no contrato HTTP independente do dominio.</p>
 *
 * <pre>{@code
 * // Uso em Controller:
 * return ResponseEntity.ok(ApiResponse.ok(petDto));
 * return ResponseEntity.status(201).body(ApiResponse.created(petDto));
 * }</pre>
 */
@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final boolean success;
    private final T data;
    private final String message;
    private final OffsetDateTime timestamp;

    private ApiResponse(boolean success, T data, String message) {
        this.success = success;
        this.data = data;
        this.message = message;
        this.timestamp = OffsetDateTime.now();
    }

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null);
    }

    public static <T> ApiResponse<T> created(T data) {
        return new ApiResponse<>(true, data, null);
    }

    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, data, message);
    }

    public static ApiResponse<Void> noContent() {
        return new ApiResponse<>(true, null, null);
    }
}
