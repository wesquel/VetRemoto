export interface TabItem { value: string; label: string; icon?: string; count?: number }

/**
 * Section switcher inside a screen. Underline for page-level sections, segmented for compact filters.
 * @startingPoint section="Navigation" subtitle="Underline and segmented tab bars with counts" viewport="700x140"
 */
export interface TabsProps {
  items?: TabItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** underline = page sections (Records, Results, Medications). segmented = filters inside a panel. */
  variant?: "underline" | "segmented";
  size?: "s" | "m";
  style?: React.CSSProperties;
}

export declare function Tabs(props: TabsProps): JSX.Element;
