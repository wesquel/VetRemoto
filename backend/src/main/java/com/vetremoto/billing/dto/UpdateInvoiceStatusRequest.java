package com.vetremoto.billing.dto;

import com.vetremoto.billing.domain.Invoice;
import jakarta.validation.constraints.NotNull;

public record UpdateInvoiceStatusRequest(@NotNull Invoice.InvoiceStatus status) {
}
