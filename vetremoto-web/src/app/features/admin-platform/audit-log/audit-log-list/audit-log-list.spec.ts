import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuditLogList } from './audit-log-list';
import { AuditLogService } from '../audit-log.service';
import { AuditLogCursorPage, AuditLogSummary } from '../../../../shared/models/audit.model';

describe('AuditLogList', () => {
  it('shows the empty state when there are no events', async () => {
    const page: AuditLogCursorPage = { data: [] };

    await TestBed.configureTestingModule({
      imports: [AuditLogList],
      providers: [{ provide: AuditLogService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<AuditLogList> = TestBed.createComponent(AuditLogList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum evento encontrado');
  });

  it('shows "Carregar mais" only when a next_cursor is present', async () => {
    const log: AuditLogSummary = {
      id: 'a1',
      actor_id: 'u1',
      actor_email: 'platform@vetremoto.dev.local',
      action: 'write',
      resource_type: 'plan',
      resource_id: 'p1',
      created_at: '2026-01-01T00:00:00Z',
    };
    const page: AuditLogCursorPage = { data: [log], next_cursor: 'abc123' };

    await TestBed.configureTestingModule({
      imports: [AuditLogList],
      providers: [{ provide: AuditLogService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<AuditLogList> = TestBed.createComponent(AuditLogList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Carregar mais');
  });
});
