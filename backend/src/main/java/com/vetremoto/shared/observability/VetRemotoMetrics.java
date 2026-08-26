package com.vetremoto.shared.observability;

import com.vetremoto.appointment.domain.AppointmentStatus;
import com.vetremoto.appointment.domain.AppointmentType;
import com.vetremoto.appointment.repository.AppointmentRepository;
import com.vetremoto.billing.service.UsageService;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.shared.tenant.TenantContext;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Metricas customizadas citadas explicitamente no roadmap 5.2: tamanho da fila
 * de atendimento e vidas ativas. Expostas via {@code /actuator/prometheus}
 * (Micrometer + Prometheus — ver decisao registrada no plano da Fase 5).
 *
 * <p>Os gauges sao calculados sob demanda a cada scrape (nao cacheados via
 * {@code @Scheduled}) — o endpoint ja e restrito a {@code auditor}/{@code platform_admin}
 * e raspagens de metricas sao pouco frequentes, entao uma consulta ao vivo e mais
 * simples e sempre atualizada, sem risco de staleness.</p>
 */
@Component
@RequiredArgsConstructor
public class VetRemotoMetrics {

    private final MeterRegistry registry;
    private final AppointmentRepository appointmentRepository;
    private final TenantRepository tenantRepository;
    private final UsageService usageService;

    @PostConstruct
    void registerGauges() {
        Gauge.builder("vetremoto.appointments.queue.size", this, VetRemotoMetrics::currentQueueSize)
                .description("Atendimentos on_demand aguardando atribuicao de veterinario, somado em todos os municipios")
                .register(registry);

        Gauge.builder("vetremoto.billing.active_lives", this, VetRemotoMetrics::currentActiveLives)
                .description("Total de vidas ativas (pets com vinculo ativo) em todos os municipios")
                .register(registry);
    }

    /**
     * {@code appointments} usa politica RLS de tenant unico (sem escopo global —
     * ver V3__Setup_Row_Level_Security.sql), entao precisa iterar tenant por
     * tenant, setando o {@code app.current_tenant_id} de cada um explicitamente
     * (mesmo padrao do {@code DevDataSeeder}), em vez de um unico "is_global_scope".
     */
    private double currentQueueSize() {
        long total = 0;
        for (var tenant : tenantRepository.findAll()) {
            TenantContext.set(tenant.getId());
            total += appointmentRepository.countByAppointmentTypeAndStatus(
                    AppointmentType.on_demand, AppointmentStatus.queued);
        }
        TenantContext.clear();
        return total;
    }

    /** {@code usage_events} ja tem RLS de escopo duplo — {@link UsageService#globalUsage()} cobre todos os tenants de uma vez. */
    private double currentActiveLives() {
        TenantContext.setGlobalScope(true);
        try {
            return usageService.globalUsage().globalActiveLives();
        } finally {
            TenantContext.clear();
        }
    }
}
