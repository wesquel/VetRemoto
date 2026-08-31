import { PetSpeciesPipe } from './pet-species.pipe';

describe('PetSpeciesPipe', () => {
  let pipe: PetSpeciesPipe;

  beforeEach(() => {
    pipe = new PetSpeciesPipe();
  });

  it('translates "dog" to "Cachorro"', () => {
    expect(pipe.transform('dog')).toBe('Cachorro');
  });

  it('translates "cat" to "Gato"', () => {
    expect(pipe.transform('cat')).toBe('Gato');
  });

  it('falls back to the raw value for an unknown species instead of hiding it', () => {
    expect(pipe.transform('bird')).toBe('bird');
  });

  it.each([null, undefined])('returns the em-dash placeholder for %s', (value) => {
    expect(pipe.transform(value)).toBe('—');
  });
});
