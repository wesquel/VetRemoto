package com.vetremoto;

import com.vetremoto.billing.domain.Contract;
import com.vetremoto.billing.domain.Plan;
import com.vetremoto.billing.domain.UsageEvent;
import com.vetremoto.billing.domain.UsageEventType;
import com.vetremoto.billing.domain.UsageSnapshotMonthly;
import com.vetremoto.billing.dto.GlobalUsageResponse;
import com.vetremoto.billing.event.BillingLimitAlertEvent;
import com.vetremoto.billing.domain.Invoice;
import com.vetremoto.billing.repository.ContractRepository;
import com.vetremoto.billing.repository.InvoiceRepository;
import com.vetremoto.billing.repository.PlanRepository;
import com.vetremoto.billing.repository.UsageEventRepository;
import com.vetremoto.billing.repository.UsageSnapshotMonthlyRepository;
import com.vetremoto.billing.service.UsageService;
import com.vetremoto.identity.domain.Tenant;
import com.vetremoto.identity.domain.User;
import com.vetremoto.identity.repository.TenantRepository;
import com.vetremoto.identity.repository.UserRepository;
import com.vetremoto.pets.domain.Pet;
import com.vetremoto.pets.domain.PetSpecies;
import com.vetremoto.pets.domain.Tutor;
import com.vetremoto.pets.repository.PetRepository;
import com.vetremoto.pets.repository.TutorRepository;
import com.vetremoto.shared.exception.BusinessRuleException;
import com.vetremoto.shared.tenant.TenantContext;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.PayloadApplicationEvent;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Testes de integracao (Postgres real) do {@link UsageService}: o calculo de vidas
 * ativas, o job diario de fechamento de snapshot (incl. disparo do alerta de 80%) e
 * o job mensal de fechamento + geracao de fatura.
 *
 * <p>Os jobs sao {@code @Scheduled}, mas chamados aqui diretamente como metodos
 * publicos comuns (nunca pelo scheduler em si) -- o proprio Javadoc de
 * {@code closeCurrentMonthSnapshotForAllTenants} explica por que isso funciona sem
 * mock nenhum: a auto-invocacao via {@code this::...} nao passa pelo proxy AOP, entao
 * quem carrega o escopo global e o {@link TenantContext#runAsGlobalSystem} (ThreadLocal,
 * synchronous), nao um {@code @Transactional} no metodo do job -- e o teste roda na
 * mesma thread, entao herda esse escopo normalmente.</p>
 *
 * <p><b>Nota sobre isolamento:</b> {@code globalUsage()} e o loop interno dos jobs
 * agregam TODOS os tenants com contrato/evento no banco (Testcontainers Postgres e
 * compartilhado entre as classes de teste da suite) -- por isso {@link #globalUsage_aggregatesActiveLivesAndMrrAcrossTenants()}
 * mede a DIFERENCA (delta) antes/depois de semear os dados deste teste, em vez de um
 * valor absoluto.</p>
 */
class UsageServiceTest extends AbstractIntegrationTest {

    @Autowired
    private UsageService usageService;

    @Autowired
    private TenantRepository tenantRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TutorRepository tutorRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private UsageEventRepository usageEventRepository;

    @Autowired
    private UsageSnapshotMonthlyRepository snapshotRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private ApplicationContext applicationContext;

    @AfterEach
    void clearTenantContext() {
        TenantContext.clear();
    }

    @Test
    void computeActiveLivesAsOf_countsOnlyPetsWhoseLastEventIsActivated() {
        Seed seed = seedTenantWithPlanAndContract(1000);
        Pet stillActive = createPet(seed.tenantId, seed.tutorId);
        Pet deactivated = createPet(seed.tenantId, seed.tutorId);

        recordUsageEvent(seed.tenantId, stillActive.getId(), UsageEventType.activated, LocalDate.of(2026, 1, 5));
        recordUsageEvent(seed.tenantId, deactivated.getId(), UsageEventType.activated, LocalDate.of(2026, 1, 5));
        recordUsageEvent(seed.tenantId, deactivated.getId(), UsageEventType.deactivated, LocalDate.of(2026, 2, 1));

        TenantContext.set(seed.tenantId);
        TenantContext.setGlobalScope(false);

        int activeAsOfJanuary = usageService.computeActiveLivesAsOf(seed.tenantId, LocalDate.of(2026, 1, 31));
        int activeAsOfMarch = usageService.computeActiveLivesAsOf(seed.tenantId, LocalDate.of(2026, 3, 1));

        // Em janeiro, os dois estavam ativos (a desativacao so acontece em fevereiro).
        assertThat(activeAsOfJanuary).isEqualTo(2);
        // Em marco, o ultimo evento de 'deactivated' ja aconteceu -- so 1 vida ativa.
        assertThat(activeAsOfMarch).isEqualTo(1);
    }

    @Test
    void getSnapshot_whenNoneExists_throwsBusinessRuleException() {
        Seed seed = seedTenantWithPlanAndContract(1000);
        UUID tenantId = seed.tenantId;

        TenantContext.set(tenantId);
        TenantContext.setGlobalScope(false);

        assertThatThrownBy(() -> usageService.getSnapshot(tenantId, LocalDate.of(2099, 1, 1)))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void runDailyUsageJob_createsSnapshotWithCorrectActiveLivesAndAmountDue() {
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("300.00"), 10);
        Pet pet = createPet(seed.tenantId, seed.tutorId);
        recordUsageEvent(seed.tenantId, pet.getId(), UsageEventType.activated, LocalDate.now().minusDays(1));

        usageService.runDailyUsageJob();

        LocalDate period = LocalDate.now().withDayOfMonth(1);
        UsageSnapshotMonthly snapshot = snapshotRepository.findByTenantIdAndPeriod(seed.tenantId, period).orElseThrow();

        assertThat(snapshot.getActiveLivesCount()).isEqualTo(1);
        assertThat(snapshot.getContractedLives()).isEqualTo(10);
        assertThat(snapshot.getAmountDue()).isEqualByComparingTo("300.00");
        assertThat(snapshot.getStatus()).isEqualTo(UsageSnapshotMonthly.SnapshotStatus.open);
    }

    @Test
    void runDailyUsageJob_calledTwice_upsertsSameSnapshotRow_doesNotDuplicate() {
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("300.00"), 10);
        Pet pet = createPet(seed.tenantId, seed.tutorId);
        recordUsageEvent(seed.tenantId, pet.getId(), UsageEventType.activated, LocalDate.now().minusDays(1));

        usageService.runDailyUsageJob();
        Pet secondPet = createPet(seed.tenantId, seed.tutorId);
        recordUsageEvent(seed.tenantId, secondPet.getId(), UsageEventType.activated, LocalDate.now().minusDays(1));
        usageService.runDailyUsageJob();

        LocalDate period = LocalDate.now().withDayOfMonth(1);
        List<UsageSnapshotMonthly> all = snapshotRepository.findByTenantIdOrderByPeriodDesc(seed.tenantId);

        assertThat(all).hasSize(1);
        assertThat(all.get(0).getActiveLivesCount()).isEqualTo(2);
        assertThat(all.get(0).getPeriod()).isEqualTo(period);
    }

    @Test
    void runDailyUsageJob_at80PercentUsage_publishesBillingLimitAlertEvent() {
        // 8 de 10 vidas contratadas = exatamente 80% -- limiar do alerta ('>= 80').
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("100.00"), 10);
        for (int i = 0; i < 8; i++) {
            Pet pet = createPet(seed.tenantId, seed.tutorId);
            recordUsageEvent(seed.tenantId, pet.getId(), UsageEventType.activated, LocalDate.now().minusDays(1));
        }

        List<BillingLimitAlertEvent> captured = new CopyOnWriteArrayList<>();
        ((ConfigurableApplicationContext) applicationContext).addApplicationListener(event -> {
            // BillingLimitAlertEvent e um record simples (nao extends ApplicationEvent) --
            // o Spring embrulha em PayloadApplicationEvent ao publicar via publishEvent(Object).
            if (event instanceof PayloadApplicationEvent<?> payloadEvent
                    && payloadEvent.getPayload() instanceof BillingLimitAlertEvent alert
                    && alert.tenantId().equals(seed.tenantId)) {
                captured.add(alert);
            }
        });

        usageService.runDailyUsageJob();

        assertThat(captured).hasSize(1);
        assertThat(captured.get(0).activeLives()).isEqualTo(8);
        assertThat(captured.get(0).contractedLives()).isEqualTo(10);
        assertThat(captured.get(0).percentReached()).isEqualTo(80);
    }

    @Test
    void runDailyUsageJob_below80PercentUsage_doesNotPublishAlert() {
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("100.00"), 10);
        Pet pet = createPet(seed.tenantId, seed.tutorId);
        recordUsageEvent(seed.tenantId, pet.getId(), UsageEventType.activated, LocalDate.now().minusDays(1));

        List<BillingLimitAlertEvent> captured = new CopyOnWriteArrayList<>();
        ((ConfigurableApplicationContext) applicationContext).addApplicationListener(event -> {
            // BillingLimitAlertEvent e um record simples (nao extends ApplicationEvent) --
            // o Spring embrulha em PayloadApplicationEvent ao publicar via publishEvent(Object).
            if (event instanceof PayloadApplicationEvent<?> payloadEvent
                    && payloadEvent.getPayload() instanceof BillingLimitAlertEvent alert
                    && alert.tenantId().equals(seed.tenantId)) {
                captured.add(alert);
            }
        });

        usageService.runDailyUsageJob();

        assertThat(captured).isEmpty();
    }

    @Test
    void runMonthlyCloseJob_closesOpenSnapshotAndGeneratesInvoice() {
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("450.00"), 20);
        LocalDate previousPeriod = LocalDate.now().minusMonths(1).withDayOfMonth(1);

        UsageSnapshotMonthly openSnapshot = new UsageSnapshotMonthly();
        openSnapshot.setTenantId(seed.tenantId);
        openSnapshot.setPeriod(previousPeriod);
        openSnapshot.setActiveLivesCount(5);
        openSnapshot.setContractedLives(20);
        openSnapshot.setAmountDue(new BigDecimal("450.00"));
        openSnapshot.setStatus(UsageSnapshotMonthly.SnapshotStatus.open);
        UsageSnapshotMonthly savedSnapshot = snapshotRepository.save(openSnapshot);

        usageService.runMonthlyCloseJob();

        UsageSnapshotMonthly closed = snapshotRepository.findByTenantIdAndPeriod(seed.tenantId, previousPeriod).orElseThrow();
        assertThat(closed.getStatus()).isEqualTo(UsageSnapshotMonthly.SnapshotStatus.closed);
        assertThat(closed.getClosedAt()).isNotNull();

        // Fatura gerada a partir do snapshot fechado, com o mesmo valor.
        List<Invoice> invoices = invoiceRepository.findByTenantId(seed.tenantId,
                org.springframework.data.domain.Pageable.unpaged()).getContent();
        assertThat(invoices).hasSize(1);
        assertThat(invoices.get(0).getUsageSnapshotId()).isEqualTo(savedSnapshot.getId());
        assertThat(invoices.get(0).getAmount()).isEqualByComparingTo("450.00");
        assertThat(invoices.get(0).getStatus()).isEqualTo(Invoice.InvoiceStatus.pending);
        assertThat(invoices.get(0).getDueDate()).isEqualTo(previousPeriod.plusMonths(1).withDayOfMonth(10));
    }

    @Test
    void runMonthlyCloseJob_doesNotReCloseAnAlreadyClosedSnapshot() {
        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("450.00"), 20);
        LocalDate previousPeriod = LocalDate.now().minusMonths(1).withDayOfMonth(1);

        UsageSnapshotMonthly alreadyClosed = new UsageSnapshotMonthly();
        alreadyClosed.setTenantId(seed.tenantId);
        alreadyClosed.setPeriod(previousPeriod);
        alreadyClosed.setActiveLivesCount(5);
        alreadyClosed.setContractedLives(20);
        alreadyClosed.setAmountDue(new BigDecimal("450.00"));
        alreadyClosed.setStatus(UsageSnapshotMonthly.SnapshotStatus.closed);
        snapshotRepository.save(alreadyClosed);

        // Nao deve lancar nem duplicar fatura -- o filtro por status=open no job pula esta linha.
        usageService.runMonthlyCloseJob();

        UsageSnapshotMonthly reloaded = snapshotRepository.findByTenantIdAndPeriod(seed.tenantId, previousPeriod).orElseThrow();
        assertThat(reloaded.getStatus()).isEqualTo(UsageSnapshotMonthly.SnapshotStatus.closed);
    }

    @Test
    void globalUsage_aggregatesActiveLivesAndMrrAcrossTenants() {
        TenantContext.setGlobalScope(true);
        GlobalUsageResponse before = usageService.globalUsage();

        Seed seed = seedTenantWithPlanAndContract(1000, new BigDecimal("777.00"), 50);
        Pet petOne = createPet(seed.tenantId, seed.tutorId);
        Pet petTwo = createPet(seed.tenantId, seed.tutorId);
        recordUsageEvent(seed.tenantId, petOne.getId(), UsageEventType.activated, LocalDate.now().minusDays(2));
        recordUsageEvent(seed.tenantId, petTwo.getId(), UsageEventType.activated, LocalDate.now().minusDays(2));

        TenantContext.setGlobalScope(true);
        GlobalUsageResponse after = usageService.globalUsage();

        assertThat(after.activeTenantsCount() - before.activeTenantsCount()).isEqualTo(1);
        assertThat(after.globalActiveLives() - before.globalActiveLives()).isEqualTo(2);
        assertThat(after.estimatedMrr().subtract(before.estimatedMrr())).isEqualByComparingTo("777.00");
    }

    // ── Helpers de seed ──────────────────────────────────────────────────────

    private record Seed(UUID tenantId, UUID tutorId, UUID planId, UUID contractId) {}

    private Seed seedTenantWithPlanAndContract(int planMaxLives) {
        return seedTenantWithPlanAndContract(planMaxLives, new BigDecimal("100.00"), 100);
    }

    private Seed seedTenantWithPlanAndContract(int planMaxLives, BigDecimal basePrice, int contractedLives) {
        String unique = UUID.randomUUID().toString().substring(0, 8);

        Tenant tenant = new Tenant();
        tenant.setName("Municipio Usage Test " + unique);
        tenant.setSlug("usage-test-" + unique);
        tenant.setStatus(Tenant.TenantStatus.active);
        UUID tenantId = tenantRepository.save(tenant).getId();

        // tutors/pets/contracts/usage_events/usage_snapshots_monthly sao protegidas por RLS
        // (algumas com policy que sequer aceita ausencia de app.current_tenant_id) -- precisa
        // estar setado ANTES de qualquer insert nessas tabelas, nao so na hora de ler depois.
        TenantContext.set(tenantId);
        TenantContext.setGlobalScope(false);

        User tutorUser = new User();
        tutorUser.setTenantId(tenantId);
        tutorUser.setFullName("Tutor Usage Test");
        tutorUser.setEmail("tutor-usage-" + unique + "@test.local");
        tutorUser.setStatus(User.UserStatus.active);
        UUID tutorUserId = userRepository.save(tutorUser).getId();

        Tutor tutor = new Tutor();
        tutor.setTenantId(tenantId);
        tutor.setUserId(tutorUserId);
        UUID tutorId = tutorRepository.save(tutor).getId();

        Plan plan = new Plan();
        plan.setName("Plano Usage Test " + unique);
        plan.setMinLives(0);
        plan.setMaxLives(planMaxLives);
        plan.setBasePrice(basePrice);
        UUID planId = planRepository.save(plan).getId();

        Contract contract = new Contract();
        contract.setTenantId(tenantId);
        contract.setPlanId(planId);
        contract.setContractedLives(contractedLives);
        contract.setStartDate(LocalDate.of(2020, 1, 1));
        contract.setCurrent(true);
        UUID contractId = contractRepository.save(contract).getId();

        return new Seed(tenantId, tutorId, planId, contractId);
    }

    private Pet createPet(UUID tenantId, UUID tutorId) {
        Pet pet = new Pet();
        pet.setTenantId(tenantId);
        pet.setTutorId(tutorId);
        pet.setName("Pet " + UUID.randomUUID());
        pet.setSpecies(PetSpecies.dog);
        pet.setDeduplicationKey(UUID.randomUUID().toString());
        return petRepository.save(pet);
    }

    private void recordUsageEvent(UUID tenantId, UUID petId, UsageEventType type, LocalDate date) {
        UsageEvent event = new UsageEvent();
        event.setTenantId(tenantId);
        event.setPetId(petId);
        event.setEventType(type);
        event.setEventDate(date);
        event.setSource("test");
        usageEventRepository.save(event);
    }
}
