import { Component, input } from '@angular/core';

export type DsButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type DsButtonSize = 's' | 'm' | 'l';

/**
 * Porte Angular do componente `Button` do Design System
 * (`Design System/components/core/Button.jsx`). O clique nativo do `<button>`
 * interno borbulha até `<app-ds-button>`, então basta usar `(click)`
 * diretamente na tag do componente — sem `@Output` próprio.
 */
@Component({
  imports: [],
  selector: 'app-ds-button',
  styleUrl: './ds-button.scss',
  templateUrl: './ds-button.html',
})
export class DsButton {
  readonly variant = input<DsButtonVariant>('primary');
  readonly size = input<DsButtonSize>('m');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly fullWidth = input(false);
  readonly iconLeft = input<string>();
  readonly iconRight = input<string>();
}
