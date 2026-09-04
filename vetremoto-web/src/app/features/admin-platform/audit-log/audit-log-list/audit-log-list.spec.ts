import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuditLogList } from './audit-log-list';
import { AuditLogService } from '../audit-log.service';
import { TenantService } from '../../tenants/tenant.service';
import { AuditExportResponse, AuditLogCursorPage, AuditLogSummary } from '../../../../shared/models/audit.model';

/** O construtor de AuditLogList busca a lista de municípios pro filtro — stub obrigatório. */
const tenantServiceStub = { provide: TenantService, useValue: { list: () => of([]) } };

describe('AuditLogList', () => {
  it('shows the empty state when there are no events', async () => {
    const page: AuditLogCursorPage = { data: [] };

    await TestBed.configureTestingModule({
      imports: [AuditLogList],
      providers: [{ provide: AuditLogService, useValue: { list: () => of(page) } }, tenantServiceStub],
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
      providers: [{ provide: AuditLogService, useValue: { list: () => of(page) } }, tenantServiceStub],
    }).compileComponents();

    const fixture: ComponentFixture<AuditLogList> = TestBed.createComponent(AuditLogList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Carregar mais');
  });

  it('polls the export status until ready and opens the file URL', async () => {
    vi.useFakeTimers();
    try {
      const page: AuditLogCursorPage = { data: [] };
      const pending: AuditExportResponse = { id: 'exp1', status: 'pending' };
      const ready: AuditExportResponse = {
        id: 'exp1',
        status: 'ready',
        file_url: 'https://files.example/export.csv',
      };
      const getExportStatus = vi
        .fn()
        .mockReturnValueOnce(of(pending))
        .mockReturnValueOnce(of(ready));
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

      await TestBed.configureTestingModule({
        imports: [AuditLogList],
        providers: [
          {
            provide: AuditLogService,
            useValue: {
              list: () => of(page),
              export: () => of({ id: 'exp1', status: 'pending' } as AuditExportResponse),
              getExportStatus,
            },
          },
          tenantServiceStub,
        ],
      }).compileComponents();

      const fixture: ComponentFixture<AuditLogList> = TestBed.createComponent(AuditLogList);
      fixture.detectChanges();

      (fixture.componentInstance as unknown as { exportCsv(): void }).exportCsv();
      await vi.advanceTimersByTimeAsync(2000);
      await vi.advanceTimersByTimeAsync(2000);

      expect(getExportStatus).toHaveBeenCalledTimes(2);
      expect(openSpy).toHaveBeenCalledWith('https://files.example/export.csv', '_blank');
    } finally {
      vi.useRealTimers();
    }
  });
});
