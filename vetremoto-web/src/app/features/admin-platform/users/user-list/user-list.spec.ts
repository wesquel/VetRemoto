import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UserList } from './user-list';
import { UserAdminService } from '../../../admin-municipal/users/user-admin.service';
import { UserAdminResponse } from '../../../../shared/models/user-admin.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('UserList (plataforma)', () => {
  it('shows the empty state when there are no global-scope users', async () => {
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

  it('lists platform staff with their translated roles', async () => {
    const user: UserAdminResponse = {
      id: 'u1',
      full_name: 'Root Plataforma',
      email: 'platform@vetremoto.dev.local',
      status: 'active',
      roles: ['platform_admin'],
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

    expect(fixture.nativeElement.textContent).toContain('Root Plataforma');
    expect(fixture.nativeElement.textContent).toContain('Administrador da Plataforma');
  });
});
