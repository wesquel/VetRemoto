/** The system's container: 12px radius, hairline border, shadow-1. Shadow deepens only when interactive. */
export interface CardProps {
  /** Renders a 17px semibold header row. */
  title?: string;
  /** Muted 13.5px line under the title. */
  subtitle?: string;
  /** Node pinned to the header's right edge (IconButton, Badge, link). */
  action?: React.ReactNode;
  /** Node in a sunken bottom bar separated by a hairline. */
  footer?: React.ReactNode;
  /** none for media/table cards, compact 16px, default 20px, loose 24px. */
  padding?: "none" | "compact" | "default" | "loose";
  /** brand tint for the one highlighted card per view (next appointment). */
  tone?: "default" | "brand";
  /** Adds hover lift and pointer cursor. Pair with onClick. */
  interactive?: boolean;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Card(props: CardProps): JSX.Element;
