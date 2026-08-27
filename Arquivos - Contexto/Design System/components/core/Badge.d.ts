/** Status pill for appointments, results and record states. Tone carries the meaning. */
export interface BadgeProps {
  /** confirmed (booked, results normal), pending (awaiting confirmation), urgent (action needed, abnormal result), live (consultation in progress), neutral (everything else). */
  tone?: "confirmed" | "pending" | "urgent" | "live" | "neutral";
  /** Optional Phosphor slug before the label. */
  icon?: string;
  /** Semantic state dot. Allowed only when the badge reports live/changing state. */
  dot?: boolean;
  size?: "s" | "m";
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Badge(props: BadgeProps): JSX.Element;
