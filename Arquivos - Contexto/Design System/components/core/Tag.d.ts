/** Neutral, often removable label: allergies, conditions, care-team specialities, filters. */
export interface TagProps {
  /** Optional leading Phosphor slug. */
  icon?: string;
  /** Supply to render the remove affordance (filter chips, editable allergy lists). */
  onRemove?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** brand tint for active filters; default for descriptive labels. */
  tone?: "default" | "brand";
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export declare function Tag(props: TagProps): JSX.Element;
