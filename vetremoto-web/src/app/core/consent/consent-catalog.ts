import { ConsentType } from '../../shared/models/lgpd.model';

/**
 * Versão "atual" de cada tipo de consentimento — não existe endpoint pra
 * descobrir isso no backend (a versão é uma string livre em
 * `CreateConsentRequest`), então o frontend precisa saber qual é a vigente,
 * como qualquer app real faria com seus próprios termos/política. Compartilhado
 * entre a tela de LGPD do cidadão e o modal de consentimento obrigatório
 * (Fase 6) — os dois precisam concordar sobre o que é "a versão vigente".
 */
export const CURRENT_CONSENT_VERSION = '2026-01';

export const CONSENT_TYPE_LABELS: Record<ConsentType, string> = {
  terms_of_use: 'Termos de uso',
  privacy_policy: 'Política de privacidade',
  video_recording: 'Gravação de vídeo nas teleconsultas',
  whatsapp_contact: 'Contato via WhatsApp',
};

/**
 * Só estes dois bloqueiam o uso do sistema no primeiro acesso — gravação de
 * vídeo e contato via WhatsApp são opcionais, pedidos no momento em que
 * fazem sentido (ex.: início de uma teleconsulta), não de largada.
 */
export const MANDATORY_CONSENT_TYPES: ConsentType[] = ['terms_of_use', 'privacy_policy'];
