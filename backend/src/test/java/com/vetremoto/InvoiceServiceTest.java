package com.vetremoto;

import com.vetremoto.billing.domain.Invoice;
import com.vetremoto.billing.domain.UsageSnapshotMonthly;
import com.vetremoto.billing.repository.UsageSnapshotMonthlyRepository;
import com.vetremoto.billing.service.InvoiceService;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.exception.ResourceNotFoundException;
import com.vetremoto.shared.tenant.TenantContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Testes de integracao (Postgres real) do {@link InvoiceService}: paginacao por tenant e transicao de status. */
class InvoiceServiceTest extends AbstractIntegrationTest {

    @Autowired
    private InvoiceService invoiceService;

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UsageSnapshotMonthlyRepository snapshotRepository;

    @Autowired
    private com.vetremoto.billing.repository.InvoiceRepository invoiceRepository;

    private UUID tenantId;

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void updateStatus_toPaid_setsPaidAtTimestamp() {
        Invoice invoice = seedInvoice(new BigDecimal("100.00"));

        Invoice updated = invoiceService.updateStatus(invoice.getId(), Invoice.InvoiceStatus.paid);

        assertThat(updated.getStatus()).isEqualTo(Invoice.InvoiceStatus.paid);
        assertThat(updated.getPaidAt()).isNotNull();
    }

    @Test
    void updateStatus_toOverdue_doesNotSetPaidAt() {
        Invoice invoice = seedInvoice(new BigDecimal("100.00"));

        Invoice updated = invoiceService.updateStatus(invoice.getId(), Invoice.InvoiceStatus.overdue);

        assertThat(updated.getStatus()).isEqualTo(Invoice.InvoiceStatus.overdue);
        assertThat(updated.getPaidAt()).isNull();
    }

    @Test
    void updateStatus_unknownId_throwsResourceNotFoundException() {
        assertThatThrownBy(() -> invoiceService.updateStatus(UUID.randomUUID(), Invoice.InvoiceStatus.paid))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void list_returnsOnlyInvoicesForRequestedTenant_paginated() {
        Invoice ourInvoice = seedInvoice(new BigDecimal("100.00"));
        UUID ourTenantId = tenantId;

        // Outro tenant, outra fatura -- nao deve aparecer na listagem do nosso.
        seedInvoice(new BigDecimal("999.00"));

        TenantContext.set(ourTenantId);
        TenantContext.setGlobalScope(false);
        Page<Invoice> page = invoiceService.list(ourTenantId, PageRequest.of(0, 10));

        assertThat(page.getContent()).extracting(Invoice::getId).containsExactly(ourInvoice.getId());
    }

    @Test
    void list_withNoInvoices_returnsEmptyPage_notError() {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        Tenant tenant = new Tenant();
        tenant.setName("Municipio Sem Fatura " + unique);
        tenant.setSlug("no-invoice-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        UUID emptyTenantId = tenantRepository.save(tenant).getId();

        TenantContext.set(emptyTenantId);
        TenantContext.setGlobalScope(false);
        Page<Invoice> page = invoiceService.list(emptyTenantId, PageRequest.of(0, 10));

        assertThat(page.getContent()).isEmpty();
        assertThat(page.getTotalElements()).isZero();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Invoice seedInvoice(BigDecimal amount) {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        Tenant tenant = new Tenant();
        tenant.setName("Municipio Invoice Test " + unique);
        tenant.setSlug("invoice-test-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        tenantId = tenantRepository.save(tenant).getId();

        TenantContext.set(tenantId);
        TenantContext.setGlobalScope(false);

        UsageSnapshotMonthly snapshot = new UsageSnapshotMonthly();
        snapshot.setTenantId(tenantId);
        snapshot.setPeriod(LocalDate.now().minusMonths(1).withDayOfMonth(1));
        snapshot.setActiveLivesCount(5);
        snapshot.setContractedLives(10);
        snapshot.setAmountDue(amount);
        snapshot.setStatus(UsageSnapshotMonthly.SnapshotStatus.closed);
        UUID snapshotId = snapshotRepository.save(snapshot).getId();

        Invoice invoice = new Invoice();
        invoice.setTenantId(tenantId);
        invoice.setUsageSnapshotId(snapshotId);
        invoice.setAmount(amount);
        invoice.setDueDate(LocalDate.now().plusDays(10));
        invoice.setStatus(Invoice.InvoiceStatus.pending);
        return invoiceRepository.save(invoice);
    }
}
