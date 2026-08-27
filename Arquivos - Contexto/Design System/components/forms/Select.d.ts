export interface SelectOption { value: string; label: string; disabled?: boolean }

/** Native select with Halden chrome: caret icon, teal focus border, label above. */
export interface SelectProps {
  label?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options?: SelectOption[];
  hint?: string;
  error?: string;
  size?: "s" | "m" | "l";
  disabled?: boolean;
  required?: boolean;
  id?: string;
  style?: React.CSSProperties;
}

export declare function Select(props: SelectProps): JSX.Element;
