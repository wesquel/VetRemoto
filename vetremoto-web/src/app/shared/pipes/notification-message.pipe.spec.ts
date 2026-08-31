import { NotificationMessagePipe } from './notification-message.pipe';

describe('NotificationMessagePipe', () => {
  let pipe: NotificationMessagePipe;

  beforeEach(() => {
    pipe = new NotificationMessagePipe();
  });

  it.each([
    ['billing_limit_alert', 'O limite de uso do plano do município está próximo de ser atingido.'],
    ['appointment_claimed', 'Um veterinário assumiu seu atendimento.'],
    ['consultation_ended', 'Sua consulta foi encerrada.'],
    ['dsr_created', 'Uma nova solicitação de direitos LGPD foi aberta.'],
  ])('translates the known template_code %s', (code, expected) => {
    expect(pipe.transform(code)).toBe(expected);
  });

  it('falls back to a humanized version of an unknown template_code (underscores -> spaces, capitalized)', () => {
    expect(pipe.transform('new_pet_registered')).toBe('New pet registered');
  });

  it('capitalizes only the first character of the fallback, leaving the rest untouched', () => {
    expect(pipe.transform('abc_def')).toBe('Abc def');
  });
});
