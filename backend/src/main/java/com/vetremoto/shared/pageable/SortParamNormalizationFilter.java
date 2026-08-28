package com.vetremoto.shared.pageable;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Traduz o parametro {@code sort} de {@code snake_case} (convencao de toda a API,
 * conforme {@code jackson.property-naming-strategy: SNAKE_CASE}) para
 * {@code camelCase} (nome real da propriedade JPA) antes do Spring Data resolver
 * o {@code Pageable}/{@code Sort}.
 *
 * <p>Sem isso, {@code sort=created_at,desc} — o que qualquer cliente manda,
 * seguindo a "Regra de Ouro" de que tudo na API e snake_case — nao resolve
 * contra a propriedade Java {@code createdAt} e lanca
 * {@code PropertyReferenceException} la dentro do repositorio. Ver
 * {@link com.vetremoto.shared.exception.GlobalExceptionHandler} pela rede de
 * seguranca pro campo que, mesmo traduzido, nao existir de verdade.</p>
 */
@Component
public class SortParamNormalizationFilter extends OncePerRequestFilter {

    private static final String SORT_PARAM = "sort";
    private static final Pattern SNAKE_SEGMENT = Pattern.compile("_([a-z0-9])");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String[] sortValues = request.getParameterValues(SORT_PARAM);
        if (sortValues == null || sortValues.length == 0) {
            chain.doFilter(request, response);
            return;
        }

        chain.doFilter(new SortNormalizingRequestWrapper(request, sortValues), response);
    }

    private static String toCamelCase(String snakeCaseToken) {
        return SNAKE_SEGMENT.matcher(snakeCaseToken).replaceAll(match -> match.group(1).toUpperCase());
    }

    private static final class SortNormalizingRequestWrapper extends HttpServletRequestWrapper {

        private final String[] normalizedSortValues;

        private SortNormalizingRequestWrapper(HttpServletRequest request, String[] originalSortValues) {
            super(request);
            this.normalizedSortValues = new String[originalSortValues.length];
            for (int i = 0; i < originalSortValues.length; i++) {
                normalizedSortValues[i] = normalizeSortValue(originalSortValues[i]);
            }
        }

        /** Cada valor pode ter varios tokens separados por virgula (propriedades + direcao). */
        private static String normalizeSortValue(String value) {
            String[] tokens = value.split(",");
            for (int i = 0; i < tokens.length; i++) {
                tokens[i] = toCamelCase(tokens[i]);
            }
            return String.join(",", tokens);
        }

        @Override
        public String getParameter(String name) {
            if (SORT_PARAM.equals(name)) {
                return normalizedSortValues.length > 0 ? normalizedSortValues[0] : null;
            }
            return super.getParameter(name);
        }

        @Override
        public String[] getParameterValues(String name) {
            if (SORT_PARAM.equals(name)) {
                return normalizedSortValues;
            }
            return super.getParameterValues(name);
        }

        @Override
        public Map<String, String[]> getParameterMap() {
            Map<String, String[]> normalized = new LinkedHashMap<>(super.getParameterMap());
            normalized.put(SORT_PARAM, normalizedSortValues);
            return normalized;
        }
    }
}
