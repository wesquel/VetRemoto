export type ConsentType = 'terms_of_use' | 'privacy_policy' | 'video_recording' | 'whatsapp_contact';
export type DsrRequestType = 'access' | 'correction' | 'portability' | 'elimination';
export type DsrStatus = 'pending' | 'in_review' | 'completed' | 'rejected';

/** POST/GET /api/v1/consents — ip_address é tirado da requisição no backend, nunca enviado pelo cliente. */
export interface CreateConsentRequest {
  consent_type: ConsentType;
  version: string;
}

export interface ConsentResponse {
  id: string;
  consent_type: string;
  version: string;
  accepted_at: string;
}

/** POST/GET /api/v1/data-subject-requests, PATCH .../{id}/resolve (só municipal_admin/platform_admin). */
export interface CreateDataSubjectRequestRequest {
  request_type: DsrRequestType;
}

export interface UpdateDataSubjectRequestRequest {
  status: DsrStatus;
  resolution_notes?: string;
}

export interface DataSubjectRequestResponse {
  id: string;
  request_type: string;
  status: DsrStatus;
  sla_due_at?: string;
  resolved_at?: string;
  created_at: string;
}
