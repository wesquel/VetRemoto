import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UserList } from './user-list';
import { UserAdminService } from '../user-admin.service';
import { UserAdminResponse } from '../../../../shared/models/user-admin.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('UserList', () => {
  it('shows the empty state when there are no users', async () => {
    const page: PageResponse<UserAdminResponse> = {
      data: [],
      meta: { page: 0, size: 50, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [UserList],
      providers: [provideRouter([]), { provide: UserAdminService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<UserList> = TestBed.createComponent(UserList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum usuário cadastrado ainda');
  });

  it('lists users with their translated roles', async () => {
    const user: UserAdminResponse = {
      id: 'u1',
      full_name: 'Ana Gestora Municipal',
      email: 'admin@joaopessoa.dev.local',
      status: 'active',
      roles: ['municipal_admin'],
      mfa_enabled: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const page: PageResponse<UserAdminResponse> = {
      data: [user],
      meta: { page: 0, size: 50, total_elements: 1, total_pages: 1 },
    };

    await TestBed.configureTestingModule({
      imports: [UserList],
      providers: [provideRouter([]), { provide: UserAdminService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<UserList> = TestBed.createComponent(UserList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ana Gestora Municipal');
    expect(fixture.nativeElement.textContent).toContain('Administrador Municipal');
  });
});
