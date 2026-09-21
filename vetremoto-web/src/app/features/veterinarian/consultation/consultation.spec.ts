import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ConsultationPage } from './consultation';
import { AppointmentService } from '../../citizen/appointments/appointment.service';
import { PetService } from '../../citizen/pets/pet.service';
import { MedicalRecordService } from '../../citizen/medical-records/medical-record.service';
import { ConsultationService } from '../consultations/consultation.service';
import { AppointmentResponse } from '../../../shared/models/appointment.model';
import { PetResponse } from '../../../shared/models/pet.model';
import { MedicalRecordResponse, PrescriptionResponse } from '../../../shared/models/medical-record.model';
import { ConsultationResponse } from '../../../shared/models/consultation.model';

const CONSULTATION_STUB: ConsultationResponse = {
  id: 'c1',
  appointment_id: 'a2',
  channel: 'video',
  video_ready: true,
};

describe('ConsultationPage', () => {
  function setup(appointment: AppointmentResponse, medicalRecordOverrides: Record<string, unknown> = {}) {
    const pet: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const paramMap = convertToParamMap({ id: appointment.id });

    return TestBed.configureTestingModule({
      imports: [ConsultationPage],
      providers: [
        provideRouter([]),
        {
          provide: AppointmentService,
          useValue: { get: () => of(appointment), listAttachments: () => of([]) },
        },
        { provide: PetService, useValue: { get: () => of(pet) } },
        {
          provide: MedicalRecordService,
          useValue: {
            timeline: () => of({ data: [], meta: { page: 0, size: 5, total_elements: 0, total_pages: 0 } }),
            listPrescriptions: () => of([]),
            ...medicalRecordOverrides,
          },
        },
        {
          provide: ConsultationService,
          // `videoCredentials` retorna null: o `app-consultation-video` monta em
          // `in_progress` e agora entra na chamada sozinho (autoJoin) — sem o stub
          // ele chamaria um método inexistente.
          useValue: { getByAppointment: () => of(CONSULTATION_STUB), videoCredentials: () => of(null) },
        },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap } } },
      ],
    }).compileComponents();
  }

  it('shows "Iniciar atendimento" for a queued appointment with no medical record yet', async () => {
    const appointment: AppointmentResponse = {
      id: 'a1',
      pet_id: 'p1',
      reason_text: 'Mancando',
      triage_classification: 'attention',
      appointment_type: 'on_demand',
      status: 'queued',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    await setup(appointment);
    const fixture: ComponentFixture<ConsultationPage> = TestBed.createComponent(ConsultationPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Iniciar atendimento');
  });

  it('recovers the medical record after a refresh mid-consultation, instead of a dead-end warning', async () => {
    const appointment: AppointmentResponse = {
      id: 'a2',
      pet_id: 'p1',
      reason_text: 'Mancando',
      triage_classification: 'attention',
      appointment_type: 'on_demand',
      status: 'in_progress',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const record: MedicalRecordResponse = {
      id: 'mr1',
      tenant_id: 't1',
      pet_id: 'p1',
      consultation_id: 'c1',
      vet_id: 'v1',
      queixa: 'Queixa recuperada',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    await setup(appointment, { getByConsultation: () => of(record) });
    const fixture: ComponentFixture<ConsultationPage> = TestBed.createComponent(ConsultationPage);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.componentInstance['medicalRecord']()).toEqual(record);
    expect(fixture.componentInstance['recordForm'].controls.queixa.value).toBe('Queixa recuperada');
    expect(fixture.nativeElement.textContent).not.toContain('atualizada');
  });

  it('shows a warning (not a crash) when the medical record cannot be recovered after refresh', async () => {
    const appointment: AppointmentResponse = {
      id: 'a2',
      pet_id: 'p1',
      reason_text: 'Mancando',
      triage_classification: 'attention',
      appointment_type: 'on_demand',
      status: 'in_progress',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    await setup(appointment, { getByConsultation: () => throwError(() => new Error('not found')) });
    const fixture: ComponentFixture<ConsultationPage> = TestBed.createComponent(ConsultationPage);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('não foi possível recuperar o prontuário');
  });

  it('creates the medical record (so prontuário/prescrição render) when an in-progress consultation has none yet', async () => {
    const appointment: AppointmentResponse = {
      id: 'a2',
      pet_id: 'p1',
      reason_text: 'Mancando',
      triage_classification: 'attention',
      appointment_type: 'on_demand',
      status: 'in_progress',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const record: MedicalRecordResponse = {
      id: 'mr1',
      tenant_id: 't1',
      pet_id: 'p1',
      consultation_id: 'c1',
      vet_id: 'v1',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const create = vi.fn().mockReturnValue(of(record));
    await setup(appointment, {
      getByConsultation: () =>
        throwError(() => new HttpErrorResponse({ status: 404, statusText: 'Not Found' })),
      create,
      listPrescriptions: () => of([]),
    });
    const fixture: ComponentFixture<ConsultationPage> = TestBed.createComponent(ConsultationPage);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(create).toHaveBeenCalledWith({ consultation_id: 'c1' });
    expect(fixture.componentInstance['medicalRecord']()).toEqual(record);
    expect(fixture.nativeElement.textContent).toContain('Prescrição');
    expect(fixture.nativeElement.textContent).not.toContain('não foi possível recuperar o prontuário');
  });

  it('accumulates prescription items locally and only calls the API once, on "emitir"', async () => {
    const appointment: AppointmentResponse = {
      id: 'a3',
      pet_id: 'p1',
      reason_text: 'Mancando',
      triage_classification: 'attention',
      appointment_type: 'on_demand',
      status: 'queued',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const record: MedicalRecordResponse = {
      id: 'mr1',
      tenant_id: 't1',
      pet_id: 'p1',
      consultation_id: 'c1',
      vet_id: 'v1',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const prescription: PrescriptionResponse = {
      id: 'rx1',
      medical_record_id: 'mr1',
      issued_by: 'v1',
      items: [
        { id: 'i1', medication: 'A', sort_order: 0 },
        { id: 'i2', medication: 'B', sort_order: 1 },
      ],
      notes: null,
      pdf_status: 'pending',
      created_at: '2026-01-01T00:00:00Z',
    };
    const createPrescription = vi.fn().mockReturnValue(of(prescription));

    await TestBed.configureTestingModule({
      imports: [ConsultationPage],
      providers: [
        provideRouter([]),
        {
          provide: AppointmentService,
          useValue: { get: () => of(appointment), listAttachments: () => of([]) },
        },
        {
          provide: PetService,
          useValue: {
            get: () =>
              of({
                id: 'p1',
                tutor_id: 't1',
                name: 'Rex',
                species: 'dog',
                status: 'active',
                created_at: '2026-01-01T00:00:00Z',
                updated_at: '2026-01-01T00:00:00Z',
              }),
          },
        },
        {
          provide: MedicalRecordService,
          useValue: {
            createPrescription,
            timeline: () => of({ data: [], meta: { page: 0, size: 5, total_elements: 0, total_pages: 0 } }),
          },
        },
        { provide: ConsultationService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a3' }) } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<ConsultationPage> = TestBed.createComponent(ConsultationPage);
    fixture.detectChanges();
    fixture.componentInstance['medicalRecord'].set(record);

    fixture.componentInstance['prescriptionForm'].setValue({
      medication: 'A',
      dosage: '',
      frequency: '',
      duration: '',
    });
    fixture.componentInstance['addPendingItem']();
    fixture.componentInstance['prescriptionForm'].setValue({
      medication: 'B',
      dosage: '',
      frequency: '',
      duration: '',
    });
    fixture.componentInstance['addPendingItem']();

    expect(fixture.componentInstance['pendingItems']()).toHaveLength(2);
    expect(createPrescription).not.toHaveBeenCalled();

    fixture.componentInstance['issuePrescription']();

    expect(createPrescription).toHaveBeenCalledTimes(1);
    expect(createPrescription).toHaveBeenCalledWith('mr1', {
      items: [
        { medication: 'A', dosage: undefined, frequency: undefined, duration: undefined },
        { medication: 'B', dosage: undefined, frequency: undefined, duration: undefined },
      ],
    });
    expect(fixture.componentInstance['pendingItems']()).toHaveLength(0);
  });
});
