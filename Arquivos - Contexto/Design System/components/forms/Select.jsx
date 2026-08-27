import React from "react";
import { Icon } from "../core/Icon.jsx";

export function Select({ label, value, onChange, options = [], hint, error, size = "m", disabled = false, required = false, id, style, ...rest }) {
  const [focus, setFocus] = React.useState(false);
  const selectId = id || React.useId();
  const h = size === "s" ? "var(--control-height-s)" : size === "l" ? "var(--control-height-l)" : "var(--control-height-m)";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, ...style }}>
      {label ? (
        <label htmlFor={selectId} style={{ fontSize: "var(--text-label-size)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>
          {label}{required ? <span style={{ color: "var(--red-500)" }}> *</span> : null}
        </label>
      ) : null}
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <select
          id={selectId} value={value} onChange={onChange} disabled={disabled}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{
            appearance: "none", width: "100%", minHeight: h, padding: "0 36px 0 12px",
            fontFamily: "var(--font-sans)", fontSize: size === "s" ? "13.5px" : "15px",
            color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)",
            background: disabled ? "var(--surface-sunken)" : "var(--surface-card)",
            border: `1px solid ${error ? "var(--border-danger)" : focus ? "var(--border-brand)" : "var(--border-default)"}`,
            borderRadius: "var(--radius-control)", boxShadow: focus ? "var(--focus-ring)" : "none",
            outline: "none", cursor: disabled ? "not-allowed" : "pointer", transition: "var(--transition-control)"
          }}
          {...rest}
        >
          {options.map(o => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
        </select>
        <Icon name="caret-down" size={15} color="var(--text-muted)" style={{ position: "absolute", right: 12, pointerEvents: "none" }} />
      </div>
      {error
        ? <p style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--text-body-s-size)", color: "var(--text-danger)" }}><Icon name="warning-circle" size={14} />{error}</p>
        : hint ? <p style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)" }}>{hint}</p> : null}
    </div>
  );
}
