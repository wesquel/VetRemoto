/** Modal sheet for decisions that need confirming: cancel appointment, share record, end consultation. */
export interface DialogProps {
  open?: boolean;
  title?: string;
  /** One or two sentences stating what will happen. */
  description?: string;
  /** Called on backdrop click, close button and Escape. */
  onClose?: () => void;
  /** Action row, right aligned. Secondary first, primary or danger last. */
  footer?: React.ReactNode;
  /** Max width in px. 420 for confirmations, 480 default, 640 for forms. */
  width?: number;
  /** danger tints the border for destructive confirmations. */
  tone?: "default" | "danger";
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Dialog(props: DialogProps): JSX.Element | null;
