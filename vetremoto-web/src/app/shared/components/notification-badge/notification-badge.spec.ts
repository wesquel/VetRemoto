import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import axe from 'axe-core';
import { NotificationBadge } from './notification-badge';
import { NotificationService } from '../../../core/notifications/notification.service';
import { NotificationResponse } from '../../../shared/models/notification.model';
import { PageResponse } from '../../../shared/models/api-response.model';

describe('NotificationBadge', () => {
  function setup(notifications: NotificationResponse[]) {
    const page: PageResponse<NotificationResponse> = {
      data: notifications,
      meta: { page: 0, size: 100, total_elements: notifications.length, total_pages: 1 },
    };

    return TestBed.configureTestingModule({
      imports: [NotificationBadge],
      providers: [provideRouter([]), { provide: NotificationService, useValue: { list: () => of(page) } }],
    }).compileComponents();
  }

  it('counts only notifications with status !== "read"', async () => {
    const notifications: NotificationResponse[] = [
      { id: 'n1', channel: 'app', template_code: 'x', payload: {}, status: 'sent', created_at: '2026-01-01T00:00:00Z' },
      { id: 'n2', channel: 'app', template_code: 'x', payload: {}, status: 'read', created_at: '2026-01-01T00:00:00Z' },
      { id: 'n3', channel: 'app', template_code: 'x', payload: {}, status: 'queued', created_at: '2026-01-01T00:00:00Z' },
    ];
    await setup(notifications);

    const fixture: ComponentFixture<NotificationBadge> = TestBed.createComponent(NotificationBadge);
    fixture.componentRef.setInput('route', '/cidadao/notificacoes');
    fixture.detectChanges();
    // timer(0, ...) ainda precisa de uma volta real do event loop, mesmo com delay 0.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance['unreadCount']()).toBe(2);
  });

  it('shows zero when there are no notifications', async () => {
    await setup([]);

    const fixture: ComponentFixture<NotificationBadge> = TestBed.createComponent(NotificationBadge);
    fixture.componentRef.setInput('route', '/cidadao/notificacoes');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance['unreadCount']()).toBe(0);
  });

  it('has no automatically detectable accessibility violations (axe-core)', async () => {
    const notifications: NotificationResponse[] = [
      { id: 'n1', channel: 'app', template_code: 'x', payload: {}, status: 'sent', created_at: '2026-01-01T00:00:00Z' },
    ];
    await setup(notifications);

    const fixture: ComponentFixture<NotificationBadge> = TestBed.createComponent(NotificationBadge);
    fixture.componentRef.setInput('route', '/cidadao/notificacoes');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    const results = await axe.run(fixture.nativeElement);
    expect(results.violations).toEqual([]);
  });
});
