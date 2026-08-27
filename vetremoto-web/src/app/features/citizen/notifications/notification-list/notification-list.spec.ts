import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { NotificationList } from './notification-list';
import { NotificationService } from '../../../../core/notifications/notification.service';
import { NotificationResponse } from '../../../../shared/models/notification.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('NotificationList', () => {
  it('shows the empty state when there are no notifications', async () => {
    const page: PageResponse<NotificationResponse> = {
      data: [],
      meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [NotificationList],
      providers: [{ provide: NotificationService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<NotificationList> = TestBed.createComponent(NotificationList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhuma notificação por aqui');
  });

  it('translates a known template_code and marks it as read on click', async () => {
    const notification: NotificationResponse = {
      id: 'n1',
      channel: 'app',
      template_code: 'billing_limit_alert',
      payload: {},
      status: 'sent',
      created_at: '2026-01-01T00:00:00Z',
    };
    const page: PageResponse<NotificationResponse> = {
      data: [notification],
      meta: { page: 0, size: 20, total_elements: 1, total_pages: 1 },
    };
    const markRead = vi.fn().mockReturnValue(of({ ...notification, status: 'read' }));

    await TestBed.configureTestingModule({
      imports: [NotificationList],
      providers: [{ provide: NotificationService, useValue: { list: () => of(page), markRead } }],
    }).compileComponents();

    const fixture: ComponentFixture<NotificationList> = TestBed.createComponent(NotificationList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('limite de uso do plano');

    fixture.componentInstance['markRead'](notification);
    expect(markRead).toHaveBeenCalledWith('n1');
  });
});
