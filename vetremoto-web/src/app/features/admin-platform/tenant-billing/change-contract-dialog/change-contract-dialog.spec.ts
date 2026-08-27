import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ChangeContractDialog, ChangeContractDialogData } from './change-contract-dialog';
import { PlanService } from '../../plans/plan.service';
import { PlanResponse } from '../../../../shared/models/billing.model';

describe('ChangeContractDialog', () => {
  it('only offers plans with visibility "available"', async () => {
    const availablePlan: PlanResponse = {
      id: 'p1',
      name: 'Básico',
      min_lives: 0,
      base_price: 100,
      visibility: 'available',
      created_at: '2026-01-01T00:00:00Z',
    };
    const legacyPlan: PlanResponse = { ...availablePlan, id: 'p2', name: 'Antigo', visibility: 'legacy' };
    const data: ChangeContractDialogData = { mode: 'create' };

    await TestBed.configureTestingModule({
      imports: [ChangeContractDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: PlanService, useValue: { list: () => of([availablePlan, legacyPlan]) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ChangeContractDialog> = TestBed.createComponent(ChangeContractDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance['plans']()).toHaveLength(1);
    expect(fixture.componentInstance['plans']()[0].name).toBe('Básico');
  });

  it('closes with the request payload on confirm', async () => {
    const dialogRefSpy = { close: vi.fn() };
    const data: ChangeContractDialogData = { mode: 'change' };

    await TestBed.configureTestingModule({
      imports: [ChangeContractDialog],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: PlanService, useValue: { list: () => of([]) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ChangeContractDialog> = TestBed.createComponent(ChangeContractDialog);
    fixture.detectChanges();

    fixture.componentInstance['form'].setValue({
      planId: 'p1',
      contractedLives: 100,
      startDate: '2026-01-01',
    });
    fixture.componentInstance['confirm']();

    expect(dialogRefSpy.close).toHaveBeenCalledWith({
      plan_id: 'p1',
      contracted_lives: 100,
      start_date: '2026-01-01',
    });
  });
});
