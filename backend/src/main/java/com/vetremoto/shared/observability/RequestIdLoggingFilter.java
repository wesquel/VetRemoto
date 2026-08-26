package com.vetremoto.shared.observability;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

/**
 * Primeiro filtro da cadeia inteira — roda ANTES da cadeia do Spring Security
 * (registrada por padrao na ordem {@code -100}; {@link Ordered#HIGHEST_PRECEDENCE}
 * garante que este filtro envolve literalmente tudo, inclusive autenticacao e
 * rate limiting). Gera/propaga {@code X-Request-Id} e loga uma linha de acesso
 * estruturada por requisicao com {@code duration_ms} (roadmap 5.2).
 *
 * <p>{@code tenant_id}/{@code user_id} sao adicionados ao MDC separadamente pelo
 * {@link com.vetremoto.shared.tenant.TenantFilter}, que ja resolve essas
 * informacoes do JWT apos a autenticacao.</p>
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIdLoggingFilter implements Filter {

    private static final String REQUEST_ID_HEADER = "X-Request-Id";
    private static final String MDC_REQUEST_ID = "request_id";
    private static final String MDC_DURATION_MS = "duration_ms";

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String requestId = resolveRequestId(httpRequest);
        MDC.put(MDC_REQUEST_ID, requestId);
        httpResponse.setHeader(REQUEST_ID_HEADER, requestId);

        long start = System.currentTimeMillis();
        try {
            chain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - start;
            MDC.put(MDC_DURATION_MS, String.valueOf(durationMs));
            log.info("{} {} -> {} ({}ms)", httpRequest.getMethod(), httpRequest.getRequestURI(),
                    httpResponse.getStatus(), durationMs);
            MDC.clear();
        }
    }

    private String resolveRequestId(HttpServletRequest request) {
        String incoming = request.getHeader(REQUEST_ID_HEADER);
        return (incoming != null && !incoming.isBlank()) ? incoming : UUID.randomUUID().toString();
    }
}
