package com.vetremoto.shared.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Formato padrao de erro da API VetRemoto.
 *
 * <p>Conforme contrato definido nas specs OpenAPI (campo {@code ErrorResponse}).
 * Nunca expoe stack trace — mensagem tecnica fica apenas nos logs internos.</p>
 *
 * <pre>{@code
 * // Construido pelo GlobalExceptionHandler — nunca instanciado diretamente nos controllers.
 * }</pre>
 */
@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ErrorResponse {

    private final OffsetDateTime timestamp;
    private final int status;
    private final String error;
    private final String message;
    private final String path;

    /**
     * Erros de validacao de campo (Bean Validation).
     * Presente apenas quando {@code status = 400} por falha de {@code @Valid}.
     */
    private final List<FieldError> validationErrors;

    @Getter
    @Builder
    public static class FieldError {
        private final String field;
        private final String message;
    }
}
