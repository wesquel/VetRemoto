import { StatusLabelPipe } from './status-label.pipe';

describe('StatusLabelPipe', () => {
  let pipe: StatusLabelPipe;

  beforeEach(() => {
    pipe = new StatusLabelPipe();
  });

  it('translates a known status within its domain', () => {
    expect(pipe.transform('scheduled', 'appointment')).toBe('Agendado');
  });

  it('scopes lookups by domain, so the same raw value can differ across domains', () => {
    expect(pipe.transform('pending', 'invoice')).toBe('Pendente');
    expect(pipe.transform('pending', 'dsr')).toBe('Pendente');
  });

  it('falls back to the raw value for a status not mapped in that domain', () => {
    expect(pipe.transform('some_future_status', 'appointment')).toBe('some_future_status');
  });

  it.each([null, undefined])('returns the em-dash placeholder for %s', (value) => {
    expect(pipe.transform(value, 'pet')).toBe('—');
  });
});
