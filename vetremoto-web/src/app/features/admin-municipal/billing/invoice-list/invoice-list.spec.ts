import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { InvoiceList } from './invoice-list';
import { BillingService } from '../billing.service';
import { TokenService } from '../../../../core/auth/token.service';
import { InvoiceResponse } from '../../../../shared/models/billing.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('InvoiceList', () => {
  it('shows the empty state when there are no invoices', async () => {
    const page: PageResponse<InvoiceResponse> = {
      data: [],
      meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [InvoiceList],
      providers: [
        { provide: BillingService, useValue: { invoices: () => of(page) } },
        { provide: TokenService, useValue: { getTenantId: () => 't1' } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<InvoiceList> = TestBed.createComponent(InvoiceList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhuma fatura ainda');
  });
});
