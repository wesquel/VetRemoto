import { DateBrPipe } from './date-br.pipe';

describe('DateBrPipe', () => {
  let pipe: DateBrPipe;

  beforeEach(() => {
    pipe = new DateBrPipe();
  });

  it('formats a date-only value in pt-BR short style', () => {
    expect(pipe.transform('2026-03-15T10:30:00Z')).toBe('15/03/2026');
  });

  it('includes the time when withTime is true', () => {
    const result = pipe.transform('2026-03-15T10:30:00Z', true);
    expect(result).toContain('15/03/2026');
    // Time portion depends on the runner's timezone, so only assert it's present.
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it.each([null, undefined, ''])('returns the em-dash placeholder for %s', (value) => {
    expect(pipe.transform(value)).toBe('—');
  });

  it('returns the em-dash placeholder for an unparseable date string', () => {
    expect(pipe.transform('not-a-date')).toBe('—');
  });
});
