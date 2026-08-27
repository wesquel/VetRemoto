import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LgpdQueue } from './lgpd-queue';
import { LgpdService } from '../../../core/consent/lgpd.service';
import { DataSubjectRequestResponse } from '../../../shared/models/lgpd.model';
import { PageResponse } from '../../../shared/models/api-response.model';

describe('LgpdQueue', () => {
  it('shows the empty state when there are no requests', async () => {
    const page: PageResponse<DataSubjectRequestResponse> = {
      data: [],
      meta: { page: 0, size: 50, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [LgpdQueue],
      providers: [{ provide: LgpdService, useValue: { listDataSubjectRequests: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<LgpdQueue> = TestBed.createComponent(LgpdQueue);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhuma solicitação registrada');
  });

  it('shows the "Resolver" action only for pending/in_review requests', async () => {
    const pendingDsr: DataSubjectRequestResponse = {
      id: 'd1',
      request_type: 'access',
      status: 'pending',
      created_at: '2026-01-01T00:00:00Z',
    };
    const completedDsr: DataSubjectRequestResponse = { ...pendingDsr, id: 'd2', status: 'completed' };
    const page: PageResponse<DataSubjectRequestResponse> = {
      data: [pendingDsr, completedDsr],
      meta: { page: 0, size: 50, total_elements: 2, total_pages: 1 },
    };

    await TestBed.configureTestingModule({
      imports: [LgpdQueue],
      providers: [{ provide: LgpdService, useValue: { listDataSubjectRequests: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<LgpdQueue> = TestBed.createComponent(LgpdQueue);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons.length).toBe(1);
  });
});
