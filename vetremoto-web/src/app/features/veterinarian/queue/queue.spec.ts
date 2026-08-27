import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Queue } from './queue';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { AppointmentResponse } from '../../../shared/models/appointment.model';
import { PageResponse } from '../../../shared/models/api-response.model';
import { PetResponse } from '../../../shared/models/pet.model';

describe('Queue', () => {
  it('splits appointments into "waiting" (no vet) and "mine" (already assigned)', async () => {
    const waitingAppointment: AppointmentResponse = {
      id: 'a1',
      pet_id: 'p1',
      reason_text: 'Vomitando',
      triage_classification: 'routine',
      appointment_type: 'on_demand',
      status: 'queued',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const myAppointment: AppointmentResponse = {
      ...waitingAppointment,
      id: 'a2',
      pet_id: 'p2',
      vet_id: 'v1',
      status: 'in_progress',
    };
    const page: PageResponse<AppointmentResponse> = {
      data: [waitingAppointment, myAppointment],
      meta: { page: 0, size: 50, total_elements: 2, total_pages: 1 },
    };
    const pet1: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const pet2: PetResponse = { ...pet1, id: 'p2', name: 'Mia', species: 'cat' };

    await TestBed.configureTestingModule({
      imports: [Queue],
      providers: [
        provideRouter([]),
        { provide: AppointmentService, useValue: { list: () => of(page) } },
        {
          provide: PetService,
          useValue: { get: (id: string) => of(id === 'p1' ? pet1 : pet2) },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<Queue> = TestBed.createComponent(Queue);
    fixture.detectChanges();

    expect(fixture.componentInstance['waiting']()).toHaveLength(1);
    expect(fixture.componentInstance['mine']()).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Rex');
    expect(fixture.nativeElement.textContent).toContain('Mia');
  });
});
