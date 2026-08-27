/** Multi-select control. Used for consent, sharing permissions and record filters. */
export interface CheckboxProps {
  label?: string;
  /** Second line at 13.5px muted; where consent detail goes. */
  description?: string;
  checked?: boolean;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  id?: string;
  style?: React.CSSProperties;
}

export declare function Checkbox(props: CheckboxProps): JSX.Element;
