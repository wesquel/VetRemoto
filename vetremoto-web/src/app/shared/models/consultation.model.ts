export type ConsultationChannel = 'video' | 'chat' | 'audio';

/**
 * POST /api/v1/consultations/{appointmentId}/start e .../end — `{appointmentId}`
 * é o ID do APPOINTMENT, não de uma consultation pré-existente (ela é criada
 * nessa própria chamada). Iniciar transiciona o appointment pra `in_progress`;
 * encerrar transiciona pra `completed`. Não existe enum de status da consulta —
 * infira pelo preenchimento de `started_at`/`ended_at`.
 */
export interface ConsultationResponse {
  id: string;
  appointment_id: string;
  started_at?: string;
  ended_at?: string;
  channel: ConsultationChannel;
  /** true quando já existe sala de vídeo (canal `video` + consulta iniciada). */
  video_ready: boolean;
}

/**
 * GET /api/v1/consultations/{appointmentId}/video-credentials
 *
 * `meeting` = resposta do CreateMeeting, `attendee` = resposta do CreateAttendee,
 * ambas no shape PascalCase da API do Chime — passar direto pro
 * `MeetingSessionConfiguration` do `amazon-chime-sdk-js` (envolto em
 * `{ Meeting }` / `{ Attendee }`). O endpoint devolve 200 com corpo `null`
 * quando o ambiente não tem provedor de vídeo (perfil local) — nesse caso o
 * componente mostra um aviso no lugar da chamada.
 */
export interface VideoCredentialsResponse {
  meeting: Record<string, unknown>;
  attendee: Record<string, unknown>;
}

/** POST /api/v1/consultations/{consultationId}/messages */
export interface CreateMessageRequest {
  body: string;
}

/** GET /api/v1/consultations/{consultationId}/messages */
export interface MessageResponse {
  id: string;
  sender_user_id: string;
  body: string;
  created_at: string;
}
