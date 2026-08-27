import { Pipe, PipeTransform } from '@angular/core';
import { statusLabel, StatusDomain } from '../utils/status';

/**
 * Traduz valores de status (enums em inglês do backend) para rótulos em
 * pt-BR, por domínio. Cada fase que introduz um novo domínio de status
 * (appointment, notification etc.) só precisa acrescentar sua entrada em
 * `shared/utils/status.ts`.
 */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined, domain: StatusDomain): string {
    return statusLabel(domain, value);
  }
}
