import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PlanList } from './plan-list';
import { PlanService } from '../plan.service';
import { PlanResponse } from '../../../../shared/models/billing.model';

describe('PlanList', () => {
  it('shows the empty state when there are no plans', async () => {
    await TestBed.configureTestingModule({
      imports: [PlanList],
      providers: [{ provide: PlanService, useValue: { list: () => of([]) } }],
    }).compileComponents();

    const fixture: ComponentFixture<PlanList> = TestBed.createComponent(PlanList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum plano cadastrado ainda');
  });

  it('renders a row per plan', async () => {
    const plan: PlanResponse = {
      id: 'p1',
      name: 'Plano Básico',
      min_lives: 0,
      max_lives: 500,
      base_price: 1500,
      visibility: 'available',
      created_at: '2026-01-01T00:00:00Z',
    };

    await TestBed.configureTestingModule({
      imports: [PlanList],
      providers: [{ provide: PlanService, useValue: { list: () => of([plan]) } }],
    }).compileComponents();

    const fixture: ComponentFixture<PlanList> = TestBed.createComponent(PlanList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Plano Básico');
  });
});
