import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AuditLogDetailDialog, AuditLogDetailDialogData } from './audit-log-detail-dialog';
import { AuditLogDetailResponse } from '../../../../shared/models/audit.model';

describe('AuditLogDetailDialog', () => {
  it('renders the actor email and action', async () => {
    const detail: AuditLogDetailResponse = {
      id: 'a1',
      actor_id: 'u1',
      actor_email: 'admin@joaopessoa.dev.local',
      action: 'write',
      resource_type: 'plan',
      resource_id: 'p1',
      created_at: '2026-01-01T00:00:00Z',
    };
    const data: AuditLogDetailDialogData = { detail };

    await TestBed.configureTestingModule({
      imports: [AuditLogDetailDialog],
      providers: [{ provide: MAT_DIALOG_DATA, useValue: data }],
    }).compileComponents();

    const fixture: ComponentFixture<AuditLogDetailDialog> = TestBed.createComponent(AuditLogDetailDialog);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('admin@joaopessoa.dev.local');
    expect(fixture.nativeElement.textContent).toContain('write');
  });
});
