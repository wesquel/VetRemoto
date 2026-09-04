import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AppointmentDetail } from './appointment-detail';
import { AppointmentService } from '../appointment.service';
import { PetService } from '../../pets/pet.service';
import { ConsultationService } from '../../../veterinarian/consultations/consultation.service';
import {
  AppointmentResponse,
  AppointmentStatus,
  AttachmentResponse,
  QueueStatusResponse,
} from '../../../../shared/models/appointment.model';
import { PetResponse } from '../../../../shared/models/pet.model';

const PET: PetResponse = {
  id: 'p1',
  tutor_id: 't1',
  name: 'Rex',
  species: 'dog',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

function appointment(status: AppointmentStatus): AppointmentResponse {
  return {
    id: '1',
    pet_id: 'p1',
    reason_text: 'Vomitando muito',
    triage_classification: 'routine',
    appointment_type: 'on_demand',
    status,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
}

function queue(overrides: Partial<QueueStatusResponse>): QueueStatusResponse {
  return { status: 'queued', position: 1, people_ahead: 0, available_vets: 1, ...overrides };
}

async function setup(
  appt: AppointmentResponse,
  extraAppointmentService: Record<string, unknown> = {},
  queueStatus: QueueStatusResponse = queue({ status: appt.status }),
) {
  await TestBed.configureTestingModule({
    imports: [AppointmentDetail],
    providers: [
      provideRouter([]),
      {
        provide: AppointmentService,
        useValue: {
          get: () => of(appt),
          listAttachments: () => of([]),
          queueStatus: () => of(queueStatus),
          ...extraAppointmentService,
        },
      },
      { provide: PetService, useValue: { get: () => of(PET) } },
      { provide: ConsultationService, useValue: {} },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
    ],
  }).compileComponents();

  const fixture: ComponentFixture<AppointmentDetail> = TestBed.createComponent(AppointmentDetail);
  fixture.detectChanges();
  // timer(0, ...) precisa de uma volta real do event loop, mesmo com delay 0.
  await new Promise((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  return fixture;
}

describe('AppointmentDetail', () => {
  it('loads the appointment and stops polling once it reaches a terminal status', async () => {
    const fixture = await setup(appointment('completed'));

    expect(fixture.nativeElement.textContent).toContain('Rex');
    expect(fixture.nativeElement.textContent).toContain('Concluído');
    expect(fixture.nativeElement.textContent).not.toContain('Anexar documento ou imagem');
  });

  it('shows the queue waiting panel with position while queued', async () => {
    const fixture = await setup(appointment('queued'), {}, queue({ position: 5, people_ahead: 4 }));

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Aguardando atendimento');
    expect(text).toContain('5º');
    expect(text).toContain('Há 4 pessoas à sua frente.');
  });

  it('shows "É a sua vez!" with a join button once called, and joins on click', async () => {
    const joinCall = vi.fn().mockReturnValue(of(appointment('in_progress')));
    const fixture = await setup(
      appointment('awaiting_citizen'),
      { joinCall },
      queue({ status: 'awaiting_citizen', position: 0, people_ahead: 0 }),
    );

    expect(fixture.nativeElement.textContent).toContain('É a sua vez!');
    const joinButton = [...fixture.nativeElement.querySelectorAll('button')].find((b: HTMLButtonElement) =>
      b.textContent?.includes('Entrar no atendimento'),
    ) as HTMLButtonElement;
    joinButton.click();

    expect(joinCall).toHaveBeenCalledWith('1');
  });

  it('lets the citizen upload an attachment while the appointment is still active', async () => {
    const attachment: AttachmentResponse = {
      id: 'a1',
      mime_type: 'application/pdf',
      url: 'https://files.example/exam.pdf',
      uploaded_at: '2026-01-02T00:00:00Z',
    };
    const uploadAttachment = vi.fn().mockReturnValue(of(attachment));
    const fixture = await setup(appointment('queued'), { uploadAttachment });

    expect(fixture.nativeElement.textContent).toContain('Anexar documento ou imagem');

    const file = new File(['conteudo'], 'exame.pdf', { type: 'application/pdf' });
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="file"]');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(uploadAttachment).toHaveBeenCalledWith('1', file);
    expect(fixture.nativeElement.textContent).toContain('Documento PDF');
  });
});
