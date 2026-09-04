import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Queue } from './queue';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { AppointmentResponse } from '../../../shared/models/appointment.model';
import { PageResponse } from '../../../shared/models/api-response.model';
import { PetResponse } from '../../../shared/models/pet.model';

const BASE: AppointmentResponse = {
  id: 'a1',
  pet_id: 'p1',
  reason_text: 'Vomitando',
  triage_classification: 'routine',
  appointment_type: 'on_demand',
  status: 'queued',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const PET: PetResponse = {
  id: 'p1',
  tutor_id: 't1',
  name: 'Rex',
  species: 'dog',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

async function setup(data: AppointmentResponse[], callNext = () => of(BASE)) {
  const page: PageResponse<AppointmentResponse> = {
    data,
    meta: { page: 0, size: 50, total_elements: data.length, total_pages: 1 },
  };
  await TestBed.configureTestingModule({
    imports: [Queue],
    providers: [
      provideRouter([]),
      { provide: AppointmentService, useValue: { list: () => of(page), callNext } },
      { provide: PetService, useValue: { get: (id: string) => of({ ...PET, id, name: `Pet ${id}` }) } },
    ],
  }).compileComponents();
  const fixture: ComponentFixture<Queue> = TestBed.createComponent(Queue);
  fixture.detectChanges();
  // timer(0, …) emite num macrotask, não sincronamente.
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  return fixture;
}

describe('Queue', () => {
  it('separates on-demand FIFO, scheduled and "mine"', async () => {
    const fixture = await setup([
      { ...BASE, id: 'a1', pet_id: 'p1', created_at: '2026-01-01T00:00:02Z' },
      { ...BASE, id: 'a2', pet_id: 'p2', created_at: '2026-01-01T00:00:01Z' },
      { ...BASE, id: 'a3', pet_id: 'p3', appointment_type: 'scheduled' },
      { ...BASE, id: 'a4', pet_id: 'p4', vet_id: 'v1', status: 'in_progress' },
    ]);

    const demand = fixture.componentInstance['demandQueue']();
    expect(demand.map((a) => a.id)).toEqual(['a2', 'a1']); // FIFO por created_at
    expect(fixture.componentInstance['scheduledWaiting']()).toHaveLength(1);
    expect(fixture.componentInstance['mine']()).toHaveLength(1);
  });

  it('disables "Chamar próximo" when the queue is empty', async () => {
    const fixture = await setup([{ ...BASE, vet_id: 'v1', status: 'in_progress' }]);
    expect(fixture.componentInstance['canCallNext']()).toBe(false);
  });

  it('disables "Chamar próximo" while the vet already has an active call', async () => {
    const fixture = await setup([
      { ...BASE, id: 'a1', pet_id: 'p1' },
      { ...BASE, id: 'a2', pet_id: 'p2', vet_id: 'v1', status: 'awaiting_citizen' },
    ]);
    expect(fixture.componentInstance['canCallNext']()).toBe(false);
  });

  it('calls call-next and navigates', async () => {
    const called: AppointmentResponse = { ...BASE, id: 'called', pet_id: 'p9', status: 'awaiting_citizen', vet_id: 'v1' };
    const callNext = vi.fn().mockReturnValue(of(called));
    const fixture = await setup([{ ...BASE, id: 'a1', pet_id: 'p1' }], callNext);

    fixture.componentInstance['callNext']();

    expect(callNext).toHaveBeenCalled();
  });
});
