import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AppointmentRequest } from './appointment-request';
import { PetService } from '../../pets/pet.service';
import { AppointmentService } from '../appointment.service';
import { PetResponse } from '../../../../shared/models/pet.model';
import { PageResponse } from '../../../../shared/models/api-response.model';

describe('AppointmentRequest', () => {
  let fixture: ComponentFixture<AppointmentRequest>;

  beforeEach(async () => {
    const pet: PetResponse = {
      id: '1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const page: PageResponse<PetResponse> = {
      data: [pet],
      meta: { page: 0, size: 100, total_elements: 1, total_pages: 1 },
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentRequest],
      providers: [
        provideRouter([]),
        { provide: PetService, useValue: { list: () => of(page) } },
        { provide: AppointmentService, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AppointmentRequest);
    fixture.detectChanges();
  });

  it('should create and load the active pets into the select', () => {
    expect(fixture.componentInstance['pets']()).toHaveLength(1);
  });

  it('shows the emergency banner only when that classification is selected', () => {
    expect(fixture.nativeElement.textContent).not.toContain('pronto-socorro veterinário');

    const selects: HTMLSelectElement[] = Array.from(fixture.nativeElement.querySelectorAll('select'));
    const triageSelect = selects.find((select) =>
      Array.from(select.options).some((option) => option.value === 'emergency_redirect'),
    );
    triageSelect!.value = 'emergency_redirect';
    triageSelect!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('pronto-socorro veterinário');
  });
});
