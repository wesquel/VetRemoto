/** Instant-effect toggle for settings rows: notifications, record sharing, waiting-room alerts. */
export interface SwitchProps {
  label?: string;
  /** Explains the consequence of turning it on. Kept under 48 characters wide. */
  description?: string;
  checked?: boolean;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  id?: string;
  style?: React.CSSProperties;
}

export declare function Switch(props: SwitchProps): JSX.Element;
