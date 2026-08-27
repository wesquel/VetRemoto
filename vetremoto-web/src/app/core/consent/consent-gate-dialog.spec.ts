import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ConsentGateDialog } from './consent-gate-dialog';
import { LgpdService } from './lgpd.service';
import { ConsentResponse } from '../../shared/models/lgpd.model';

describe('ConsentGateDialog', () => {
  it('only submits once both checkboxes are checked', async () => {
    const consent: ConsentResponse = {
      id: 'c1',
      consent_type: 'terms_of_use',
      version: '2026-01',
      accepted_at: '2026-01-01T00:00:00Z',
    };
    const createConsent = vi.fn().mockReturnValue(of(consent));
    const dialogRefSpy = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ConsentGateDialog],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: LgpdService, useValue: { createConsent } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ConsentGateDialog> = TestBed.createComponent(ConsentGateDialog);
    fixture.detectChanges();

    fixture.componentInstance['confirm']();
    expect(createConsent).not.toHaveBeenCalled();
    expect(dialogRefSpy.close).not.toHaveBeenCalled();

    fixture.componentInstance['form'].setValue({ termsOfUse: true, privacyPolicy: true });
    fixture.componentInstance['confirm']();

    expect(createConsent).toHaveBeenCalledTimes(2);
    expect(dialogRefSpy.close).toHaveBeenCalledWith(true);
  });
});
