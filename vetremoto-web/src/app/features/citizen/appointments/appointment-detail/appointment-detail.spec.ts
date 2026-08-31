import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AppointmentDetail } from './appointment-detail';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { ConsultationService } from '../../../veterinarian/consultations/consultation.service';
import { AppointmentResponse, AttachmentResponse } from '../../../../shared/models/appointment.model';
import { PetResponse } from '../../../../shared/models/pet.model';

describe('AppointmentDetail', () => {
  it('loads the appointment and stops polling once it reaches a terminal status', async () => {
    const appointment: AppointmentResponse = {
      id: '1',
      pet_id: 'p1',
      reason_text: 'Vomitando muito',
      triage_classification: 'routine',
      appointment_type: 'on_demand',
      status: 'completed',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const pet: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const paramMap = convertToParamMap({ id: '1' });

    await TestBed.configureTestingModule({
      imports: [AppointmentDetail],
      providers: [
        provideRouter([]),
        {
          provide: AppointmentService,
          useValue: { get: () => of(appointment), listAttachments: () => of([]) },
        },
        { provide: PetService, useValue: { get: () => of(pet) } },
        { provide: ConsultationService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<AppointmentDetail> = TestBed.createComponent(AppointmentDetail);
    fixture.detectChanges();
    // timer(0, ...) ainda precisa de uma volta real do event loop, mesmo com delay 0.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rex');
    expect(fixture.nativeElement.textContent).toContain('Concluído');
    expect(fixture.nativeElement.textContent).not.toContain('Anexar documento ou imagem');
  });

  it('lets the citizen upload an attachment while the appointment is still active', async () => {
    const appointment: AppointmentResponse = {
      id: '1',
      pet_id: 'p1',
      reason_text: 'Vomitando muito',
      triage_classification: 'routine',
      appointment_type: 'on_demand',
      status: 'queued',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const pet: PetResponse = {
      id: 'p1',
      tutor_id: 't1',
      name: 'Rex',
      species: 'dog',
      status: 'active',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    };
    const attachment: AttachmentResponse = {
      id: 'a1',
      mime_type: 'application/pdf',
      url: 'https://files.example/exam.pdf',
      uploaded_at: '2026-01-02T00:00:00Z',
    };
    const uploadAttachment = vi.fn().mockReturnValue(of(attachment));
    const paramMap = convertToParamMap({ id: '1' });

    await TestBed.configureTestingModule({
      imports: [AppointmentDetail],
      providers: [
        provideRouter([]),
        {
          provide: AppointmentService,
          useValue: { get: () => of(appointment), listAttachments: () => of([]), uploadAttachment },
        },
        { provide: PetService, useValue: { get: () => of(pet) } },
        { provide: ConsultationService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap } } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<AppointmentDetail> = TestBed.createComponent(AppointmentDetail);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Anexar documento ou imagem');

    const file = new File(['conteudo'], 'exame.pdf', { type: 'application/pdf' });
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="file"]');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(uploadAttachment).toHaveBeenCalledWith('1', file);
    expect(fixture.nativeElement.textContent).toContain('application/pdf');
  });
});
