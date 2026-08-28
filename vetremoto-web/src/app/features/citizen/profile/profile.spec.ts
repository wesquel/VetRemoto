import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Profile } from './profile';
import { AuthStore } from '../../../core/store/auth.store';
import { AuthService } from '../../../core/auth/auth.service';
import { UserProfileDto } from '../../../shared/models/auth.model';
import { VeterinarianService } from '../../admin-municipal/veterinarians/veterinarian.service';
import { VeterinarianSelfResponse } from '../../../shared/models/veterinarian.model';

describe('Profile', () => {
  it('renders the user name, email and translated role', async () => {
    const user: UserProfileDto = {
      id: 'u1',
      full_name: 'Maria Cidadã',
      email: 'cidadao@joaopessoa.dev.local',
      tenant_slug: 'joaopessoa',
      roles: ['citizen'],
      mfa_enabled: false,
    };
    const authStore = TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: VeterinarianService, useValue: {} },
        { provide: AuthService, useValue: {} },
      ],
    }).inject(AuthStore);
    authStore.setAuthenticatedUser(user);

    const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Maria Cidadã');
    expect(fixture.nativeElement.textContent).toContain('cidadao@joaopessoa.dev.local');
    expect(fixture.nativeElement.textContent).toContain('Cidadão');
    expect(fixture.nativeElement.textContent).not.toContain('Informações profissionais');
  });

  it('loads and shows the professional info section for a veterinarian', async () => {
    const user: UserProfileDto = {
      id: 'u2',
      full_name: 'Dr. João Veterinário',
      email: 'vet@joaopessoa.dev.local',
      tenant_slug: 'joaopessoa',
      roles: ['veterinarian'],
      mfa_enabled: false,
    };
    const vetProfile: VeterinarianSelfResponse = {
      crmv: 'CRMV-PB-0001',
      specialties: ['clínica geral'],
      availability_status: 'available',
      phone: '83999990000',
    };

    const authStore = TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: VeterinarianService, useValue: { getSelf: () => of(vetProfile) } },
        { provide: AuthService, useValue: {} },
      ],
    }).inject(AuthStore);
    authStore.setAuthenticatedUser(user);

    const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Informações profissionais');
    expect(fixture.nativeElement.textContent).toContain('CRMV-PB-0001');
  });
});
