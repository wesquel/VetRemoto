import React from "react";
import { Icon } from "../core/Icon.jsx";

export function Tabs({ items = [], value, onChange, variant = "underline", size = "m", style, ...rest }) {
  const [hover, setHover] = React.useState(null);
  const seg = variant === "segmented";
  const fs = size === "s" ? "13.5px" : "15px";
  return (
    <div
      role="tablist"
      style={{
        display: "flex", alignItems: "center", gap: seg ? 2 : "var(--space-7)",
        padding: seg ? 3 : 0, background: seg ? "var(--surface-sunken)" : "transparent",
        border: seg ? "1px solid var(--border-subtle)" : "none",
        borderBottom: seg ? "1px solid var(--border-subtle)" : "1px solid var(--border-subtle)",
        borderRadius: seg ? "var(--radius-control)" : 0, ...style
      }}
      {...rest}
    >
      {items.map(it => {
        const on = value === it.value;
        const hot = hover === it.value;
        return (
          <button
            key={it.value} role="tab" aria-selected={on} type="button"
            onClick={() => onChange && onChange(it.value)}
            onMouseEnter={() => setHover(it.value)} onMouseLeave={() => setHover(null)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              minHeight: seg ? 30 : size === "s" ? 34 : 40, padding: seg ? "0 12px" : "0 0 2px",
              fontFamily: "var(--font-sans)", fontSize: fs,
              fontWeight: on ? "var(--weight-semibold)" : "var(--weight-medium)",
              color: on ? (seg ? "var(--text-strong)" : "var(--text-brand)") : hot ? "var(--text-body)" : "var(--text-muted)",
              background: seg ? (on ? "var(--surface-card)" : "transparent") : "transparent",
              border: "none",
              borderRadius: seg ? "var(--radius-sm)" : 0,
              boxShadow: seg && on ? "var(--shadow-1)" : "none",
              borderBottom: seg ? "none" : `2px solid ${on ? "var(--action-primary)" : "transparent"}`,
              marginBottom: seg ? 0 : -1,
              cursor: "pointer", transition: "var(--transition-control)", whiteSpace: "nowrap"
            }}
          >
            {it.icon ? <Icon name={it.icon} size={size === "s" ? 15 : 17} /> : null}
            {it.label}
            {it.count != null ? (
              <span className="tabular" style={{ minWidth: 20, padding: "1px 6px", fontSize: "11.5px", fontWeight: "var(--weight-semibold)", color: on ? "var(--text-brand)" : "var(--text-muted)", background: on ? "var(--teal-50)" : "var(--n-100)", borderRadius: "var(--radius-pill)" }}>{it.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
