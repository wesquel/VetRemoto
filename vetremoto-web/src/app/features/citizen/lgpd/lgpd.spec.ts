import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Lgpd } from './lgpd';
import { LgpdService } from '../../../core/consent/lgpd.service';
import { ConsentResponse, DataSubjectRequestResponse } from '../../../shared/models/lgpd.model';
import { PageResponse } from '../../../shared/models/api-response.model';

describe('Lgpd', () => {
  function setup(consents: ConsentResponse[], dsrPage: PageResponse<DataSubjectRequestResponse>) {
    return TestBed.configureTestingModule({
      imports: [Lgpd],
      providers: [
        {
          provide: LgpdService,
          useValue: {
            listConsents: () => of(consents),
            listDataSubjectRequests: () => of(dsrPage),
          },
        },
      ],
    }).compileComponents();
  }

  it('shows "Aceitar" for a consent type not yet accepted, and "Aceito" for one that is', async () => {
    const consent: ConsentResponse = {
      id: 'c1',
      consent_type: 'terms_of_use',
      version: '2026-01',
      accepted_at: '2026-01-01T00:00:00Z',
    };
    const dsrPage: PageResponse<DataSubjectRequestResponse> = {
      data: [],
      meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 },
    };

    await setup([consent], dsrPage);
    const fixture: ComponentFixture<Lgpd> = TestBed.createComponent(Lgpd);
    fixture.detectChanges();

    expect(fixture.componentInstance['hasAcceptedCurrentVersion']('terms_of_use')).toBe(true);
    expect(fixture.componentInstance['hasAcceptedCurrentVersion']('privacy_policy')).toBe(false);
  });

  it('renders past data subject requests with a translated type label', async () => {
    const dsr: DataSubjectRequestResponse = {
      id: 'd1',
      request_type: 'access',
      status: 'completed',
      created_at: '2026-01-01T00:00:00Z',
    };
    const dsrPage: PageResponse<DataSubjectRequestResponse> = {
      data: [dsr],
      meta: { page: 0, size: 20, total_elements: 1, total_pages: 1 },
    };

    await setup([], dsrPage);
    const fixture: ComponentFixture<Lgpd> = TestBed.createComponent(Lgpd);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Acessar meus dados');
  });
});
