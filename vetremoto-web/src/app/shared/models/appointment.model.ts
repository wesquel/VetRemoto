export type TriageClassification = 'routine' | 'attention' | 'emergency_redirect';
export type AppointmentType = 'on_demand' | 'scheduled';
export type AppointmentStatus =
  | 'queued'
  | 'awaiting_citizen'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show';

/** POST /api/v1/appointments */
export interface CreateAppointmentRequest {
  pet_id: string;
  /** 5–500 caracteres. */
  reason_text: string;
  triage_classification: TriageClassification;
  appointment_type: AppointmentType;
  /** Obrigatório se `appointment_type='scheduled'`, proibido se `on_demand` (400 se violar). */
  scheduled_at?: string;
}

export interface AppointmentResponse {
  id: string;
  pet_id: string;
  /** Preenchido só depois que um veterinário der "assign". */
  vet_id?: string;
  reason_text: string;
  triage_classification: string;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  scheduled_at?: string;
  created_at: string;
  updated_at: string;
}

/**
 * PATCH /api/v1/appointments/{id}/status. Máquina de estados real:
 * queued → scheduled → in_progress → (completed | cancelled | no_show);
 * queued também pode ir direto pra in_progress/cancelled/no_show.
 * Transição inválida retorna 422.
 */
export interface UpdateAppointmentStatusRequest {
  status: AppointmentStatus;
  cancellation_reason?: string;
}

/**
 * GET /api/v1/appointments/{id}/queue-status — situação do cidadão na fila,
 * polida pela tela de espera enquanto o status é `queued`/`awaiting_citizen`.
 */
export interface QueueStatusResponse {
  status: AppointmentStatus;
  /** Posição na fila (pessoas à frente + 1); 0 quando não está em fila. */
  position: number;
  people_ahead: number;
  /** `null`/ausente quando não há amostras suficientes pra estimar. */
  estimated_wait_minutes?: number;
  available_vets: number;
  /** Só em `awaiting_citizen`: quando o veterinário chamou. */
  called_at?: string;
  /** Só em `awaiting_citizen`: até quando o cidadão pode entrar. */
  accept_deadline?: string;
}

/** GET/POST /api/v1/appointments/{id}/attachments — documento/imagem anexado pelo tutor. */
export interface AttachmentResponse {
  id: string;
  mime_type: string;
  /** URL assinada de curta duração. */
  url: string;
  uploaded_at: string;
}

/** GET /api/v1/appointments/me/patients — só `veterinarian`. */
export interface PatientSummary {
  pet_id: string;
  pet_name: string;
  pet_species: 'dog' | 'cat';
  last_appointment_at: string;
  appointments_count: number;
}
