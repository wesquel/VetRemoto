import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TenantBilling } from './tenant-billing';
import { TenantService } from '../tenants/tenant.service';
import { BillingService } from '../../admin-municipal/billing/billing.service';
import { PlanService } from '../plans/plan.service';
import { TenantSummaryResponse } from '../../../shared/models/tenant.model';
import { ContractResponse } from '../../../shared/models/billing.model';

describe('TenantBilling', () => {
  it('shows "Criar contrato" when the selected tenant has no current contract', async () => {
    const tenant: TenantSummaryResponse = { id: 't1', name: 'Prefeitura de João Pessoa', slug: 'joaopessoa', status: 'active' };

    await TestBed.configureTestingModule({
      imports: [TenantBilling],
      providers: [
        { provide: TenantService, useValue: { list: () => of([tenant]) } },
        {
          provide: BillingService,
          useValue: {
            contracts: () => of([]),
            invoices: () => of({ data: [], meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 } }),
            currentUsage: () => of(null),
          },
        },
        { provide: PlanService, useValue: { list: () => of([]) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<TenantBilling> = TestBed.createComponent(TenantBilling);
    fixture.detectChanges();

    fixture.componentInstance['selectTenant']('t1');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Criar contrato');
  });

  it('shows "Mudar plano" when the selected tenant already has a current contract', async () => {
    const tenant: TenantSummaryResponse = { id: 't1', name: 'Prefeitura de João Pessoa', slug: 'joaopessoa', status: 'active' };
    const contract: ContractResponse = {
      id: 'c1',
      tenant_id: 't1',
      plan_id: 'p1',
      contracted_lives: 100,
      start_date: '2026-01-01',
      is_current: true,
      created_at: '2026-01-01T00:00:00Z',
    };

    await TestBed.configureTestingModule({
      imports: [TenantBilling],
      providers: [
        { provide: TenantService, useValue: { list: () => of([tenant]) } },
        {
          provide: BillingService,
          useValue: {
            contracts: () => of([contract]),
            invoices: () => of({ data: [], meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 } }),
            currentUsage: () => of(null),
          },
        },
        { provide: PlanService, useValue: { list: () => of([]) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<TenantBilling> = TestBed.createComponent(TenantBilling);
    fixture.detectChanges();

    fixture.componentInstance['selectTenant']('t1');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Mudar plano');
  });
});
