import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { VeterinarianList } from './veterinarian-list';
import { VeterinarianService } from '../veterinarian.service';
import { VeterinarianAdminResponse } from '../../../../shared/models/veterinarian.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('VeterinarianList', () => {
  it('shows the empty state when there are no veterinarians', async () => {
    const page: PageResponse<VeterinarianAdminResponse> = {
      data: [],
      meta: { page: 0, size: 50, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [VeterinarianList],
      providers: [provideRouter([]), { provide: VeterinarianService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<VeterinarianList> = TestBed.createComponent(VeterinarianList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum veterinário cadastrado ainda');
  });

  it('lists veterinarians returned by the backend', async () => {
    const vet: VeterinarianAdminResponse = {
      id: 'v1',
      user_id: 'u1',
      full_name: 'Dr. João Veterinário',
      email: 'vet@joaopessoa.dev.local',
      status: 'active',
      crmv: 'CRMV-PB-0001',
      availability_status: 'available',
      created_at: '2026-01-01T00:00:00Z',
    };
    const page: PageResponse<VeterinarianAdminResponse> = {
      data: [vet],
      meta: { page: 0, size: 50, total_elements: 1, total_pages: 1 },
    };

    await TestBed.configureTestingModule({
      imports: [VeterinarianList],
      providers: [provideRouter([]), { provide: VeterinarianService, useValue: { list: () => of(page) } }],
    }).compileComponents();

    const fixture: ComponentFixture<VeterinarianList> = TestBed.createComponent(VeterinarianList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Dr. João Veterinário');
    expect(fixture.nativeElement.textContent).toContain('CRMV-PB-0001');
  });
});
