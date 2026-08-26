package com.vetremoto.shared.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;
import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Envelope de resposta paginada.
 *
 * <p>Wrap de {@link org.springframework.data.domain.Page} para expor
 * apenas os campos necessarios ao cliente — nunca o objeto Page completo.</p>
 *
 * <pre>{@code
 * // Uso em Controller:
 * Page<PetDto> page = petService.listPets(pageable);
 * return ResponseEntity.ok(PageResponse.from(page));
 * }</pre>
 */
@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PageResponse<T> {

    private final List<T> data;
    private final PageMeta meta;

    private PageResponse(List<T> data, PageMeta meta) {
        this.data = data;
        this.meta = meta;
    }

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                new PageMeta(
                        page.getNumber(),
                        page.getSize(),
                        page.getTotalElements(),
                        page.getTotalPages()
                )
        );
    }

    @Getter
    public static class PageMeta {
        private final int page;
        private final int size;
        private final long totalElements;
        private final int totalPages;

        public PageMeta(int page, int size, long totalElements, int totalPages) {
            this.page = page;
            this.size = size;
            this.totalElements = totalElements;
            this.totalPages = totalPages;
        }
    }
}
