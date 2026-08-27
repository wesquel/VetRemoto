import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { UsageDashboard } from './usage-dashboard';
import { BillingService } from '../billing.service';
import { TokenService } from '../../../../core/auth/token.service';

describe('UsageDashboard', () => {
  it('shows the empty state when the backend returns 422 (no snapshot yet)', async () => {
    const error = new HttpErrorResponse({ status: 422 });

    await TestBed.configureTestingModule({
      imports: [UsageDashboard],
      providers: [
        {
          provide: BillingService,
          useValue: {
            currentUsage: () => throwError(() => error),
            usageHistory: () => of([]),
            contracts: () => of([]),
          },
        },
        { provide: TokenService, useValue: { getTenantId: () => 't1' } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<UsageDashboard> = TestBed.createComponent(UsageDashboard);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ainda sem dados de uso deste mês');
  });
});
