import { Pipe, PipeTransform } from '@angular/core';

/**
 * Traduz `template_code` para uma mensagem legível em pt-BR. O backend não
 * manda título/corpo prontos (`payload` é JSON livre) — a tradução é
 * responsabilidade do frontend. Qualquer código não mapeado aqui cai num
 * fallback legível (troca `_` por espaço, capitaliza), para não quebrar
 * quando o backend criar novos templates.
 */
const KNOWN_TEMPLATES: Record<string, string> = {
  billing_limit_alert: 'O limite de uso do plano do município está próximo de ser atingido.',
  appointment_claimed: 'Um veterinário assumiu seu atendimento.',
  consultation_ended: 'Sua consulta foi encerrada.',
  dsr_created: 'Uma nova solicitação de direitos LGPD foi aberta.',
};

@Pipe({ name: 'notificationMessage' })
export class NotificationMessagePipe implements PipeTransform {
  transform(templateCode: string): string {
    if (KNOWN_TEMPLATES[templateCode]) {
      return KNOWN_TEMPLATES[templateCode];
    }
    return templateCode.replace(/_/g, ' ').replace(/^./, (char) => char.toUpperCase());
  }
}
