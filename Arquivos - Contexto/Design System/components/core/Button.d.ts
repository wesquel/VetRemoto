/**
 * Primary action control. Four variants, three sizes, pill-free 8px radius.
 * @startingPoint section="Core" subtitle="Buttons, icon buttons, badges, tags and cards" viewport="700x260"
 */
export interface ButtonProps {
  /** primary = one per view. secondary = neutral. ghost = low emphasis in toolbars. danger = destructive/cancel-appointment. */
  variant?: "primary" | "secondary" | "ghost" | "danger";
  /** s = 32px dense tables, m = 40px default, l = 48px mobile + marketing CTAs. */
  size?: "s" | "m" | "l";
  /** Phosphor slug rendered before the label. */
  iconLeft?: string;
  /** Phosphor slug rendered after the label. */
  iconRight?: string;
  /** Swaps the leading icon for a spinner and blocks interaction. */
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to container width. Used on mobile and inside dialogs. */
  fullWidth?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Button(props: ButtonProps): JSX.Element;
