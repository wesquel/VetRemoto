/** Square or round icon-only control. Always carries an accessible label. */
export interface IconButtonProps {
  /** Phosphor slug, e.g. "dots-three-vertical". */
  icon: string;
  /** Required: used as aria-label and native tooltip. */
  label: string;
  size?: "s" | "m" | "l";
  /** neutral toolbars, brand emphasis, solid primary, danger destructive, onMedia for video overlays. */
  tone?: "neutral" | "brand" | "solid" | "danger" | "onMedia";
  /** round is reserved for video-call controls and avatars-adjacent actions. */
  shape?: "square" | "round";
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  style?: React.CSSProperties;
}

export declare function IconButton(props: IconButtonProps): JSX.Element;
