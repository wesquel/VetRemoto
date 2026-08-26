export type NotificationChannel = 'app' | 'sms' | 'whatsapp' | 'email';
export type NotificationStatus = 'queued' | 'sent' | 'failed' | 'read';

/**
 * GET /api/v1/notifications (paginado), PATCH /api/v1/notifications/{id}/read.
 * Sem título/corpo prontos — `template_code` + `payload` (JSON livre) é o que
 * existe; traduzir `template_code` pra texto em PT-BR é responsabilidade do
 * frontend (não há campo de "não lida" separado — usar `status !== 'read'`).
 */
export interface NotificationResponse {
  id: string;
  channel: NotificationChannel;
  template_code: string;
  payload: Record<string, unknown>;
  status: NotificationStatus;
  sent_at?: string;
  created_at: string;
}
