/** POST /api/v1/medical-records — 409 se já existe prontuário para essa consultation_id. */
export interface CreateMedicalRecordRequest {
  consultation_id: string;
  queixa?: string;
  anamnese?: string;
  avaliacao?: string;
  diagnostico?: string;
  conduta?: string;
}

/** PATCH /api/v1/medical-records/{id} — auto-save incremental. 422 se a consultation já foi encerrada. */
export type UpdateMedicalRecordRequest = Omit<CreateMedicalRecordRequest, 'consultation_id'>;

export interface MedicalRecordResponse {
  id: string;
  tenant_id: string;
  pet_id: string;
  consultation_id: string;
  vet_id: string;
  queixa?: string;
  anamnese?: string;
  avaliacao?: string;
  diagnostico?: string;
  conduta?: string;
  created_at: string;
  updated_at: string;
}

/** Card da timeline — GET /api/v1/pets/{petId}/medical-records (paginado). */
export interface MedicalRecordSummary {
  id: string;
  vet_id: string;
  queixa?: string;
  conduta_resumo?: string;
  created_at: string;
}

export interface PrescriptionItemInput {
  medication: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
}

export interface PrescriptionItemResponse extends PrescriptionItemInput {
  id: string;
  sort_order: number;
}

/** POST /api/v1/medical-records/{id}/prescriptions */
export interface CreatePrescriptionRequest {
  items: PrescriptionItemInput[];
  /** "Orientações ao tutor" — texto livre da prescrição inteira, exibido em destaque no PDF. */
  notes?: string;
}

export interface PrescriptionResponse {
  id: string;
  medical_record_id: string;
  issued_by: string;
  items: PrescriptionItemResponse[];
  notes: string | null;
  /** Nunca 'failed' no código atual — geração de PDF é síncrona e ou funciona ou lança erro. */
  pdf_status: 'pending' | 'ready';
  created_at: string;
}

/** GET /api/v1/prescriptions/{id}/pdf — gera o PDF na primeira chamada (síncrono), cacheia depois. */
export interface PrescriptionPdfResponse {
  file_url: string;
  expires_at: string;
}
