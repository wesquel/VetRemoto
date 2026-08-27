import { Component, input } from '@angular/core';

export type AlertTone = 'warning' | 'danger' | 'info';

const ICONS: Record<AlertTone, string> = {
  warning: 'warning',
  danger: 'warning-circle',
  info: 'info',
};

/** Banner de aviso inline (ex.: alerta de emergência) — tons do Design System (`--status-*`/`--surface-*-subtle`). */
@Component({
  imports: [],
  selector: 'app-alert',
  styleUrl: './alert.scss',
  templateUrl: './alert.html',
})
export class Alert {
  readonly tone = input<AlertTone>('info');

  protected readonly icon = ICONS;
}
