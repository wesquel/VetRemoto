import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { UserForm } from './user-form';
import { UserAdminService } from '../../../admin-municipal/users/user-admin.service';
import { UserAdminResponse } from '../../../../shared/models/user-admin.model';

describe('UserForm (plataforma)', () => {
  it('renders the "new user" title and requires a password when there is no id in the route', async () => {
    await TestBed.configureTestingModule({
      imports: [UserForm],
      providers: [provideRouter([]), { provide: UserAdminService, useValue: {} }],
    }).compileComponents();

    const fixture: ComponentFixture<UserForm> = TestBed.createComponent(UserForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Novo usuário');
    expect(fixture.componentInstance['form'].controls.password.hasError('required')).toBe(true);
  });

  it('loads and pre-fills the user when editing, showing current roles instead of the password field', async () => {
    const user: UserAdminResponse = {
      id: '123',
      full_name: 'Root Plataforma',
      email: 'platform@vetremoto.dev.local',
      status: 'active',
      roles: ['platform_admin'],
      mfa_enabled: false,
      created_at: '2026-01-01T00:00:00Z',
    };
    const paramMap = convertToParamMap({ id: '123' });

    await TestBed.configureTestingModule({
      imports: [UserForm],
      providers: [
        provideRouter([]),
        { provide: UserAdminService, useValue: { get: () => of(user) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), snapshot: { paramMap } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<UserForm> = TestBed.createComponent(UserForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Editar usuário');
    expect(fixture.componentInstance['form'].controls.fullName.value).toBe('Root Plataforma');
    expect(fixture.componentInstance['form'].controls.password.hasError('required')).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Administrador da Plataforma');
  });
});
