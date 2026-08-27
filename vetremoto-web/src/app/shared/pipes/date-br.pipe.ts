import { Pipe, PipeTransform } from '@angular/core';

/** Formata datas/horários ISO do backend para o padrão pt-BR. */
@Pipe({ name: 'dateBr' })
export class DateBrPipe implements PipeTransform {
  transform(value: string | null | undefined, withTime = false): string {
    if (!value) {
      return '—';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: withTime ? 'short' : undefined,
    }).format(date);
  }
}
