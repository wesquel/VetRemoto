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
  /** Stub local — nunca é uma URL de vídeo real (Chime SDK fica pra Fase 6 do backend). */
  join_url?: string;
  session_token?: string;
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
