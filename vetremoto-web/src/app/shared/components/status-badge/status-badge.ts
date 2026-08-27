import { Component, computed, input } from '@angular/core';
import { statusLabel, statusTone, StatusDomain } from '../../utils/status';

/**
 * Pílula de status colorida — porte Angular do componente `Badge` do Design
 * System (`Design System/components/core/Badge.jsx`), acoplado aos domínios
 * de status já traduzidos em `shared/utils/status.ts` (mesma fonte que
 * `StatusLabelPipe`, pra rótulo e tom nunca ficarem incoerentes entre si).
 */
@Component({
  imports: [],
  selector: 'app-status-badge',
  styleUrl: './status-badge.scss',
  templateUrl: './status-badge.html',
})
export class StatusBadge {
  readonly domain = input.required<StatusDomain>();
  readonly value = input.required<string | null | undefined>();

  protected readonly label = computed(() => statusLabel(this.domain(), this.value()));
  protected readonly tone = computed(() => statusTone(this.domain(), this.value()));
}
