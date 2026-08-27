import { Component, forwardRef, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type DsInputType = 'text' | 'email' | 'password' | 'number' | 'date' | 'datetime-local';

let nextId = 0;

/**
 * Porte Angular do componente `Input` do Design System
 * (`Design System/components/forms/Input.jsx`), como `ControlValueAccessor`
 * pra plugar direto em `formControlName`. `error` é uma mensagem já resolvida
 * pelo componente pai (mesmo contrato do DS — este componente não valida,
 * só exibe).
 */
@Component({
  imports: [],
  selector: 'app-ds-input',
  styleUrl: './ds-input.scss',
  templateUrl: './ds-input.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsInput),
      multi: true,
    },
  ],
})
export class DsInput implements ControlValueAccessor {
  readonly label = input<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly type = input<DsInputType>('text');
  readonly placeholder = input<string>();
  readonly iconLeft = input<string>();
  readonly suffix = input<string>();
  readonly multiline = input(false);
  readonly rows = input(4);
  readonly required = input(false);
  readonly autocomplete = input<string>();
  readonly min = input<number | string>();
  readonly max = input<number | string>();
  readonly step = input<number | string>();

  protected readonly inputId = `ds-input-${nextId++}`;
  protected value = '';
  protected disabledState = false;

  private onChange: (value: string | number | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | number | null): void {
    this.value = value === null || value === undefined ? '' : String(value);
  }

  registerOnChange(fn: (value: string | number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState = isDisabled;
  }

  protected handleInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.value = target.value;
    if (this.type() === 'number') {
      this.onChange(target.value === '' ? null : Number(target.value));
      return;
    }
    this.onChange(target.value);
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
