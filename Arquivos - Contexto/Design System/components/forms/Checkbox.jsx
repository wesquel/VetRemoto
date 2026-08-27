import React from "react";
import { Icon } from "../core/Icon.jsx";

export function Checkbox({ label, description, checked = false, onChange, disabled = false, id, style, ...rest }) {
  const boxId = id || React.useId();
  return (
    <label htmlFor={boxId} style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: disabled ? "not-allowed" : "pointer", minHeight: 24, ...style }}>
      <input
        id={boxId} type="checkbox" checked={checked} onChange={onChange} disabled={disabled}
        style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} {...rest}
      />
      <span
        aria-hidden="true"
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, flex: "none", marginTop: 1,
          background: disabled ? "var(--surface-sunken)" : checked ? "var(--action-primary)" : "var(--surface-card)",
          border: `1px solid ${disabled ? "var(--border-default)" : checked ? "var(--action-primary)" : "var(--border-strong)"}`,
          borderRadius: "var(--radius-sm)", color: "#fff", transition: "var(--transition-control)"
        }}
      >
        {checked ? <Icon name="check" size={13} weight="bold" /> : null}
      </span>
      {(label || description) ? (
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {label ? <span style={{ fontSize: "var(--text-body-m-size)", color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)" }}>{label}</span> : null}
          {description ? <span style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)" }}>{description}</span> : null}
        </span>
      ) : null}
    </label>
  );
}
