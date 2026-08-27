export interface RadioOption { value: string; label: string; description?: string; disabled?: boolean }

/** Grouped single choice with a legend. Preferred over Select for 2-4 options that need explanation. */
export interface RadioProps {
  /** Shared input name for the group. */
  name: string;
  options?: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  /** Rendered as the fieldset legend. */
  label?: string;
  /** row for two short options, column when options carry descriptions. */
  layout?: "row" | "column";
  disabled?: boolean;
  style?: React.CSSProperties;
}

export declare function Radio(props: RadioProps): JSX.Element;
