import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { PlanFormDialog, PlanFormDialogData } from './plan-form-dialog';
import { PlanService } from '../plan.service';

describe('PlanFormDialog', () => {
  it('disables name and minLives when editing an existing plan', async () => {
    const data: PlanFormDialogData = {
      plan: {
        id: 'p1',
        name: 'Plano Básico',
        min_lives: 0,
        max_lives: 500,
        base_price: 1500,
        visibility: 'available',
        created_at: '2026-01-01T00:00:00Z',
      },
    };

    await TestBed.configureTestingModule({
      imports: [PlanFormDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: PlanService, useValue: {} },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<PlanFormDialog> = TestBed.createComponent(PlanFormDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance['form'].controls.name.disabled).toBe(true);
    expect(fixture.componentInstance['form'].controls.minLives.disabled).toBe(true);
    expect(fixture.componentInstance['form'].controls.basePrice.disabled).toBe(false);
  });

  it('leaves fields enabled when creating a new plan', async () => {
    await TestBed.configureTestingModule({
      imports: [PlanFormDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: PlanService, useValue: {} },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<PlanFormDialog> = TestBed.createComponent(PlanFormDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance['form'].controls.name.disabled).toBe(false);
  });
});
