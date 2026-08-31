import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TenantFormDialog, TenantFormDialogData } from './tenant-form-dialog';
import { TenantService } from '../tenant.service';

describe('TenantFormDialog', () => {
  it('disables slug when editing an existing tenant', async () => {
    const data: TenantFormDialogData = {
      tenant: {
        id: 't1',
        name: 'Prefeitura de João Pessoa',
        slug: 'joaopessoa',
        status: 'active',
        created_at: '2026-01-01T00:00:00Z',
      },
    };

    await TestBed.configureTestingModule({
      imports: [TenantFormDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: TenantService, useValue: {} },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<TenantFormDialog> = TestBed.createComponent(TenantFormDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance['form'].controls.slug.disabled).toBe(true);
    expect(fixture.componentInstance['form'].controls.name.disabled).toBe(false);
  });

  it('leaves slug enabled and defaults status to onboarding when creating a new tenant', async () => {
    await TestBed.configureTestingModule({
      imports: [TenantFormDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: TenantService, useValue: {} },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<TenantFormDialog> = TestBed.createComponent(TenantFormDialog);
    fixture.detectChanges();

    expect(fixture.componentInstance['form'].controls.slug.disabled).toBe(false);
    expect(fixture.componentInstance['form'].controls.status.value).toBe('onboarding');
  });

  it('rejects a slug with uppercase letters or spaces', async () => {
    await TestBed.configureTestingModule({
      imports: [TenantFormDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: TenantService, useValue: {} },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<TenantFormDialog> = TestBed.createComponent(TenantFormDialog);
    fixture.detectChanges();

    const slugControl = fixture.componentInstance['form'].controls.slug;
    slugControl.setValue('João Pessoa');
    expect(slugControl.hasError('pattern')).toBe(true);

    slugControl.setValue('joao-pessoa');
    expect(slugControl.valid).toBe(true);
  });
});
