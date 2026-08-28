import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { VeterinarianForm } from './veterinarian-form';
import { VeterinarianService } from '../veterinarian.service';
import { VeterinarianAdminResponse } from '../../../../shared/models/veterinarian.model';

describe('VeterinarianForm', () => {
  it('renders the "new veterinarian" title and requires a password when there is no id in the route', async () => {
    await TestBed.configureTestingModule({
      imports: [VeterinarianForm],
      providers: [provideRouter([]), { provide: VeterinarianService, useValue: {} }],
    }).compileComponents();

    const fixture: ComponentFixture<VeterinarianForm> = TestBed.createComponent(VeterinarianForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Novo veterinário');
    expect(fixture.componentInstance['form'].controls.password.hasError('required')).toBe(true);
  });

  it('loads and pre-fills the veterinarian when editing an existing one, without requiring a password', async () => {
    const vet: VeterinarianAdminResponse = {
      id: '123',
      user_id: 'u1',
      full_name: 'Dr. João Veterinário',
      email: 'vet@joaopessoa.dev.local',
      status: 'active',
      crmv: 'CRMV-PB-0001',
      specialties: ['clínica geral', 'cirurgia'],
      availability_status: 'available',
      created_at: '2026-01-01T00:00:00Z',
    };
    const paramMap = convertToParamMap({ id: '123' });

    await TestBed.configureTestingModule({
      imports: [VeterinarianForm],
      providers: [
        provideRouter([]),
        { provide: VeterinarianService, useValue: { get: () => of(vet) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(paramMap), snapshot: { paramMap } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<VeterinarianForm> = TestBed.createComponent(VeterinarianForm);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Editar veterinário');
    expect(fixture.componentInstance['form'].controls.fullName.value).toBe('Dr. João Veterinário');
    expect(fixture.componentInstance['form'].controls.specialties.value).toBe('clínica geral, cirurgia');
    expect(fixture.componentInstance['form'].controls.password.hasError('required')).toBe(false);
  });
});
