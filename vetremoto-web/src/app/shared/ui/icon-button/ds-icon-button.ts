import { Component, input } from '@angular/core';

export type DsIconButtonSize = 's' | 'm' | 'l';
export type DsIconButtonTone = 'neutral' | 'brand' | 'danger';

/** Porte Angular do componente `IconButton` do Design System (`Design System/components/core/IconButton.jsx`). */
@Component({
  imports: [],
  selector: 'app-ds-icon-button',
  styleUrl: './ds-icon-button.scss',
  templateUrl: './ds-icon-button.html',
})
export class DsIconButton {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly size = input<DsIconButtonSize>('m');
  readonly tone = input<DsIconButtonTone>('neutral');
  readonly disabled = input(false);
  readonly type = input<'button' | 'submit'>('button');
}
