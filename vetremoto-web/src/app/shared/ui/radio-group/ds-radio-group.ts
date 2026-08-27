import { Component, forwardRef, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface DsRadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

let nextName = 0;

/** Porte Angular do componente `Radio` do Design System (`Design System/components/forms/Radio.jsx`). */
@Component({
  imports: [],
  selector: 'app-ds-radio-group',
  styleUrl: './ds-radio-group.scss',
  templateUrl: './ds-radio-group.html',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsRadioGroup),
      multi: true,
    },
  ],
})
export class DsRadioGroup implements ControlValueAccessor {
  readonly label = input<string>();
  readonly options = input.required<DsRadioOption[]>();
  readonly layout = input<'row' | 'column'>('column');

  protected readonly name = `ds-radio-group-${nextName++}`;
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

  protected select(value: string): void {
    this.value = value;
    this.onChange(value);
    this.onTouched();
  }
}
