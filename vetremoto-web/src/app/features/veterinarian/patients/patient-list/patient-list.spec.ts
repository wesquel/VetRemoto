import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PatientList } from './patient-list';
import { AppointmentService } from '../../../citizen/appointments/appointment.service';
import { PatientSummary } from '../../../../shared/models/appointment.model';

describe('PatientList', () => {
  it('renders one card per distinct patient returned by the backend', async () => {
    const patients: PatientSummary[] = [
      {
        pet_id: 'p1',
        pet_name: 'Rex',
        pet_species: 'dog',
        last_appointment_at: '2026-01-05T00:00:00Z',
        appointments_count: 3,
      },
      {
        pet_id: 'p2',
        pet_name: 'Mia',
        pet_species: 'cat',
        last_appointment_at: '2026-01-01T00:00:00Z',
        appointments_count: 1,
      },
    ];

    await TestBed.configureTestingModule({
      imports: [PatientList],
      providers: [
        provideRouter([]),
        { provide: AppointmentService, useValue: { listMyPatients: () => of(patients) } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<PatientList> = TestBed.createComponent(PatientList);
    fixture.detectChanges();

    expect(fixture.componentInstance['patients']()).toHaveLength(2);
    expect(fixture.nativeElement.textContent).toContain('Rex');
    expect(fixture.nativeElement.textContent).toContain('Mia');
  });
});
