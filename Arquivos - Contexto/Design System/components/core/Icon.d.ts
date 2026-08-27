export type IconWeight = "thin" | "light" | "regular" | "bold" | "fill" | "duotone";

export interface IconProps {
  /** Phosphor icon slug without the `ph-` prefix, e.g. "calendar-blank", "video-camera". */
  name: string;
  /** Pixel size or any CSS length. Default 18. */
  size?: number | string;
  /** Phosphor weight. Halden uses "regular" everywhere except filled status glyphs. */
  weight?: IconWeight;
  /** CSS color. Defaults to currentColor so icons inherit text color. */
  color?: string;
  /** Accessible label. Omit for decorative icons (renders aria-hidden). */
  label?: string;
  style?: React.CSSProperties;
}

export declare function Icon(props: IconProps): JSX.Element;
