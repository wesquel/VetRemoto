import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ResolveDsrDialog, ResolveDsrDialogData } from './resolve-dsr-dialog';

describe('ResolveDsrDialog', () => {
  let component: ResolveDsrDialog;
  let dialogRefSpy: { close: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    dialogRefSpy = { close: vi.fn() };
    const data: ResolveDsrDialogData = { requestTypeLabel: 'Acessar meus dados' };

    await TestBed.configureTestingModule({
      imports: [ResolveDsrDialog],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ResolveDsrDialog> = TestBed.createComponent(ResolveDsrDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('closes with the chosen status and notes on confirm', () => {
    component['form'].setValue({ status: 'rejected', resolutionNotes: 'Dados insuficientes' });
    component['confirm']();

    expect(dialogRefSpy.close).toHaveBeenCalledWith({
      status: 'rejected',
      resolution_notes: 'Dados insuficientes',
    });
  });
});
