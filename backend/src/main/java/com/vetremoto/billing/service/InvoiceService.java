package com.vetremoto.billing.service;

import com.vetremoto.billing.domain.Invoice;
import com.vetremoto.billing.repository.InvoiceRepository;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;

    @Transactional(readOnly = true)
    public Page<Invoice> list(UUID tenantId, Pageable pageable) {
        return invoiceRepository.findByTenantId(tenantId, pageable);
    }

    @Transactional
    public Invoice updateStatus(UUID invoiceId, Invoice.InvoiceStatus status) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", invoiceId));
        invoice.setStatus(status);
        if (status == Invoice.InvoiceStatus.paid) {
            invoice.setPaidAt(OffsetDateTime.now());
        }
        return invoiceRepository.save(invoice);
    }
}
