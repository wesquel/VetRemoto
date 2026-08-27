import React from "react";
import { Icon } from "./Icon.jsx";

export function Tag({ children, icon, onRemove, tone = "default", style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const brand = tone === "brand";
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, height: 26, padding: onRemove ? "0 4px 0 10px" : "0 10px",
        fontSize: "13px", fontWeight: "var(--weight-medium)",
        color: brand ? "var(--text-brand)" : "var(--text-body)",
        background: brand ? "var(--surface-brand-subtle)" : "var(--surface-sunken)",
        border: `1px solid ${brand ? "var(--teal-100)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-badge)", ...style
      }}
      {...rest}
    >
      {icon ? <Icon name={icon} size={14} /> : null}
      {children}
      {onRemove ? (
        <button
          type="button" aria-label="Remove" onClick={onRemove}
          onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
          style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18,
            border: "none", borderRadius: "var(--radius-pill)", cursor: "pointer",
            background: hover ? "var(--n-200)" : "transparent", color: "var(--text-muted)", padding: 0,
            transition: "var(--transition-control)"
          }}
        >
          <Icon name="x" size={11} />
        </button>
      ) : null}
    </span>
  );
}
