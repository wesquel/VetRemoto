import { Component, forwardRef, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface DsSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

let nextId = 0;

/**
 * Porte Angular do componente `Select` do Design System
 * (`Design System/components/forms/Select.jsx`) — `<select>` nativo estilizado
 * (acessível e correto em mobile de propósito, não é um dropdown customizado),
 * como `ControlValueAccessor` pra plugar direto em `formControlName`.
 */
@Component({
  imports: [],
  selector: 'app-ds-select',
  styleUrl: './ds-select.scss',
  templateUrl: './ds-select.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsSelect),
      multi: true,
    },
  ],
})
export class DsSelect implements ControlValueAccessor {
  readonly label = input<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly options = input.required<DsSelectOption[]>();
  readonly placeholder = input<string>();
  readonly required = input(false);

  protected readonly selectId = `ds-select-${nextId++}`;
  protected value = '';
  protected disabledState = false;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value = value ?? '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState = isDisabled;
  }

  protected handleChange(event: Event): void {
    this.value = (event.target as HTMLSelectElement).value;
    this.onChange(this.value);
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
