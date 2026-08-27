import { Pipe, PipeTransform } from '@angular/core';
import { PetSpecies } from '../models/pet.model';

const LABELS: Record<PetSpecies, string> = {
  dog: 'Cachorro',
  cat: 'Gato',
};

/** Só `dog`/`cat` existem no backend — não invente outras espécies aqui. */
@Pipe({ name: 'petSpecies' })
export class PetSpeciesPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? (LABELS[value as PetSpecies] ?? value) : '—';
  }
}
