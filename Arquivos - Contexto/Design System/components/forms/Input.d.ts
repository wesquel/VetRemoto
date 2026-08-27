/** Text field with label above, hint or error below. Never uses placeholder as label. */
export interface InputProps {
  /** Always supply a label; it renders above the field at 13px semibold. */
  label?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  /** Example content only, never a substitute for the label. */
  placeholder?: string;
  type?: string;
  /** Helper text below the field. */
  hint?: string;
  /** Error message; replaces hint and turns the border red. */
  error?: string;
  /** Leading Phosphor slug, e.g. "magnifying-glass". */
  iconLeft?: string;
  /** Trailing static text, e.g. "mmol/L". */
  suffix?: React.ReactNode;
  size?: "s" | "m" | "l";
  /** Renders a textarea instead of an input. */
  multiline?: boolean;
  rows?: number;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  style?: React.CSSProperties;
}

export declare function Input(props: InputProps): JSX.Element;
