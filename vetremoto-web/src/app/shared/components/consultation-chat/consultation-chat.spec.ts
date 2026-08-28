import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import axe from 'axe-core';
import { ConsultationChat } from './consultation-chat';
import { ConsultationService } from '../../../features/veterinarian/consultations/consultation.service';
import { AuthStore } from '../../../core/store/auth.store';
import { MessageResponse } from '../../models/consultation.model';
import { UserProfileDto } from '../../models/auth.model';

describe('ConsultationChat', () => {
  it('marks messages from the current user as "mine" and renders the rest', async () => {
    const messages: MessageResponse[] = [
      { id: 'm1', sender_user_id: 'u1', body: 'Oi doutor', created_at: '2026-01-01T00:00:00Z' },
      { id: 'm2', sender_user_id: 'u2', body: 'Oi, tudo bem?', created_at: '2026-01-01T00:01:00Z' },
    ];

    await TestBed.configureTestingModule({
      imports: [ConsultationChat],
      providers: [
        {
          provide: ConsultationService,
          useValue: { listMessages: () => of(messages), listAttachments: () => of([]) },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ConsultationChat> = TestBed.createComponent(ConsultationChat);
    fixture.componentRef.setInput('consultationId', 'c1');
    const authStore = TestBed.inject(AuthStore);
    authStore.setAuthenticatedUser({ id: 'u1' } as UserProfileDto);
    fixture.detectChanges();
    // timer(0, ...) ainda precisa de uma volta real do event loop, mesmo com delay 0.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance['isMine'](messages[0])).toBe(true);
    expect(fixture.componentInstance['isMine'](messages[1])).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Oi doutor');
    expect(fixture.nativeElement.textContent).toContain('Oi, tudo bem?');
  });

  it('has no automatically detectable accessibility violations (axe-core)', async () => {
    const messages: MessageResponse[] = [
      { id: 'm1', sender_user_id: 'u1', body: 'Oi doutor', created_at: '2026-01-01T00:00:00Z' },
    ];

    await TestBed.configureTestingModule({
      imports: [ConsultationChat],
      providers: [
        {
          provide: ConsultationService,
          useValue: { listMessages: () => of(messages), listAttachments: () => of([]) },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ConsultationChat> = TestBed.createComponent(ConsultationChat);
    fixture.componentRef.setInput('consultationId', 'c1');
    const authStore = TestBed.inject(AuthStore);
    authStore.setAuthenticatedUser({ id: 'u1' } as UserProfileDto);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });
});
