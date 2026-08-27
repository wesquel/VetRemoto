import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { UsageGlobal } from './usage-global';
import { UsageGlobalService } from './usage-global.service';
import { GlobalUsageResponse } from '../../../shared/models/billing.model';

describe('UsageGlobal', () => {
  it('renders the aggregate stats', async () => {
    const usage: GlobalUsageResponse = {
      active_tenants_count: 3,
      global_active_lives: 420,
      estimated_mrr: 12500.5,
      history: [],
    };

    await TestBed.configureTestingModule({
      imports: [UsageGlobal],
      providers: [{ provide: UsageGlobalService, useValue: { get: () => of(usage) } }],
    }).compileComponents();

    const fixture: ComponentFixture<UsageGlobal> = TestBed.createComponent(UsageGlobal);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('420');
    expect(fixture.nativeElement.textContent).toContain('Municípios ativos');
  });
});
