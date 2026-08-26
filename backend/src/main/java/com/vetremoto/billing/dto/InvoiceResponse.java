package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.Invoice;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record InvoiceResponse(
        UUID id, UUID tenantId, BigDecimal amount, LocalDate dueDate,
        String status, OffsetDateTime paidAt, OffsetDateTime createdAt
) {
    public static InvoiceResponse from(Invoice i) {
        return new InvoiceResponse(i.getId(), i.getTenantId(), i.getAmount(), i.getDueDate(),
                i.getStatus().name(), i.getPaidAt(), i.getCreatedAt());
    }
}
