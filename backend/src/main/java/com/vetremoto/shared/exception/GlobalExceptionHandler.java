package com.vetremoto.shared.exception;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.vetremoto.shared.dto.ErrorResponse;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;

/**
 * Tratamento centralizado de excecoes da API VetRemoto.
 *
 * <p><b>Regra critica:</b> nenhum stack trace, mensagem tecnica interna ou
 * detalhe de implementacao e exposto no corpo da resposta ao cliente.
 * Erros tecnicos sao logados com {@code log.error()} para o CloudWatch;
 * o cliente recebe apenas a mensagem de negocio.</p>
 *
 * <p>Formato de resposta: {@link ErrorResponse} — conforme contrato OpenAPI.</p>
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // ── 400 Bad Request — falha de validacao Bean Validation (@Valid) ─────────
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {

        List<ErrorResponse.FieldError> fieldErrors = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(e -> ErrorResponse.FieldError.builder()
                        .field(e.getField())
                        .message(e.getDefaultMessage())
                        .build())
                .toList();

        return ResponseEntity
                .badRequest()
                .body(buildError(400, "Validation Error", "Payload invalido.", request, fieldErrors));
    }

    // ── 400 — campo de ordenacao (?sort=) invalido ───────────────────────────
    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<ErrorResponse> handleInvalidSortProperty(
            PropertyReferenceException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .badRequest()
                .body(buildError(400, "Bad Request",
                        "Campo de ordenacao invalido: " + ex.getPropertyName(), request, null));
    }

    // ── 423 Locked — conta temporariamente bloqueada (excesso de tentativas) ─
    @ExceptionHandler(AccountLockedException.class)
    public ResponseEntity<ErrorResponse> handleAccountLocked(
            AccountLockedException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.LOCKED)
                .body(buildError(423, "Locked", ex.getMessage(), request, null));
    }

    // ── 401 Unauthorized — token ausente, expirado ou invalido ──────────────
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuth(
            AuthenticationException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(buildError(401, "Unauthorized", "Token ausente, expirado ou invalido.", request, null));
    }

    // ── 401 — contexto de tenant invalido ────────────────────────────────────
    @ExceptionHandler(TenantContextException.class)
    public ResponseEntity<ErrorResponse> handleTenantContext(
            TenantContextException ex,
            HttpServletRequest request) {
        log.warn("TenantContextException: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(buildError(401, "Unauthorized", ex.getMessage(), request, null));
    }

    // ── 403 Forbidden ─────────────────────────────────────────────────────────
    @ExceptionHandler({AccessDeniedException.class, ForbiddenException.class})
    public ResponseEntity<ErrorResponse> handleForbidden(
            RuntimeException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(buildError(403, "Forbidden", "Acesso negado.", request, null));
    }

    // ── 404 Not Found ─────────────────────────────────────────────────────────
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(
            ResourceNotFoundException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(buildError(404, "Not Found", ex.getMessage(), request, null));
    }

    // ── 409 Conflict ──────────────────────────────────────────────────────────
    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ErrorResponse> handleConflict(
            ConflictException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(buildError(409, "Conflict", ex.getMessage(), request, null));
    }

    // ── 422 Unprocessable Entity — regra de negocio ───────────────────────────
    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ErrorResponse> handleBusinessRule(
            BusinessRuleException ex,
            HttpServletRequest request) {
        return ResponseEntity
                .status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(buildError(422, "Unprocessable Entity", ex.getMessage(), request, null));
    }

    // ── 500 Internal Server Error — catch-all ─────────────────────────────────
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(
            Exception ex,
            HttpServletRequest request) {
        // Stack trace APENAS no log — nunca na resposta ao cliente.
        log.error("Erro interno nao tratado em {}: {}", request.getRequestURI(), ex.getMessage(), ex);
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(buildError(500, "Internal Server Error", "Erro interno. Contate o suporte.", request, null));
    }

    // ─── Helper ──────────────────────────────────────────────────────────────
    private ErrorResponse buildError(
            int status,
            String error,
            String message,
            HttpServletRequest request,
            List<ErrorResponse.FieldError> validationErrors) {

        return ErrorResponse.builder()
                .timestamp(OffsetDateTime.now())
                .status(status)
                .error(error)
                .message(message)
                .path(request.getRequestURI())
                .validationErrors(validationErrors)
                .build();
    }
}
