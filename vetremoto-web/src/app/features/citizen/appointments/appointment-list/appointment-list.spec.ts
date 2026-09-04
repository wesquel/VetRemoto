import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AppointmentList } from './appointment-list';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { AppointmentResponse } from '../../../../shared/models/appointment.model';
import { PageResponse } from '../../../../shared/models/api-response.model';
import { PetResponse } from '../../../../shared/models/pet.model';

describe('AppointmentList', () => {
  function makePets(): PageResponse<PetResponse> {
    const pet: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    return { data: [pet], meta: { page: 0, size: 100, total_elements: 1, total_pages: 1 } };
  }

  it('shows the empty state when there are no appointments', async () => {
    const appointments: PageResponse<AppointmentResponse> = {
      data: [],
      meta: { page: 0, size: 20, total_elements: 0, total_pages: 0 },
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentList],
      providers: [
        provideRouter([]),
        { provide: AppointmentService, useValue: { list: () => of(appointments) } },
        { provide: PetService, useValue: { list: () => of(makePets()) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<AppointmentList> = TestBed.createComponent(AppointmentList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Nenhum atendimento solicitado ainda');
  });

  it('shows the pet name (not the raw id) on each appointment card', async () => {
    const appointment: AppointmentResponse = {
      id: 'a1',
      pet_id: 'p1',
      reason_text: 'Vomitando muito',
      triage_classification: 'routine',
      appointment_type: 'on_demand',
      status: 'queued',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const appointments: PageResponse<AppointmentResponse> = {
      data: [appointment],
      meta: { page: 0, size: 20, total_elements: 1, total_pages: 1 },
    };

    await TestBed.configureTestingModule({
      imports: [AppointmentList],
      providers: [
        provideRouter([]),
        { provide: AppointmentService, useValue: { list: () => of(appointments) } },
        { provide: PetService, useValue: { list: () => of(makePets()) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<AppointmentList> = TestBed.createComponent(AppointmentList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rex');
  });
});
