/** Short label on hover or focus. Wraps the trigger element. */
export interface TooltipProps {
  /** Under 40 characters, no full stop. Never carries information required to act. */
  label: string;
  placement?: "top" | "bottom" | "left" | "right";
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Tooltip(props: TooltipProps): JSX.Element;
