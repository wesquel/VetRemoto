/** Transient confirmation (floating) or persistent banner (inline). One tone per message. */
export interface ToastProps {
  tone?: "info" | "success" | "warning" | "danger";
  title?: string;
  /** Detail line. Say what happened and what the user can do next. */
  message?: string;
  /** Optional single action node, usually a ghost Button. */
  action?: React.ReactNode;
  onDismiss?: () => void;
  /** inline drops the shadow and width cap so it can sit in page flow as a banner. */
  inline?: boolean;
  style?: React.CSSProperties;
}

export declare function Toast(props: ToastProps): JSX.Element;
