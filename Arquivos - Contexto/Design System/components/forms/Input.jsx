import React from "react";
import { Icon } from "../core/Icon.jsx";

export function Input({ label, value, onChange, placeholder, type = "text", hint, error, iconLeft, suffix, size = "m", multiline = false, rows = 4, disabled = false, required = false, id, style, ...rest }) {
  const [focus, setFocus] = React.useState(false);
  const inputId = id || React.useId();
  const h = size === "s" ? "var(--control-height-s)" : size === "l" ? "var(--control-height-l)" : "var(--control-height-m)";
  const fieldStyle = {
    display: "flex", alignItems: "center", gap: 8,
    minHeight: multiline ? undefined : h, padding: multiline ? "10px 12px" : "0 12px",
    background: disabled ? "var(--surface-sunken)" : "var(--surface-card)",
    border: `1px solid ${error ? "var(--border-danger)" : focus ? "var(--border-brand)" : "var(--border-default)"}`,
    borderRadius: "var(--radius-control)",
    boxShadow: focus ? "var(--focus-ring)" : "none",
    transition: "var(--transition-control)"
  };
  const bare = {
    flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent",
    fontFamily: "var(--font-sans)", fontSize: size === "s" ? "13.5px" : "15px", color: "var(--text-strong)",
    resize: multiline ? "vertical" : undefined, lineHeight: multiline ? "1.55" : undefined, padding: 0
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, ...style }}>
      {label ? (
        <label htmlFor={inputId} style={{ fontSize: "var(--text-label-size)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>
          {label}{required ? <span style={{ color: "var(--red-500)" }}> *</span> : null}
        </label>
      ) : null}
      <div style={fieldStyle}>
        {iconLeft ? <Icon name={iconLeft} size={17} color="var(--text-faint)" /> : null}
        {multiline
          ? <textarea id={inputId} rows={rows} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={bare} {...rest}></textarea>
          : <input id={inputId} type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={bare} {...rest} />}
        {suffix ? <span style={{ fontSize: "13px", color: "var(--text-muted)", flex: "none" }}>{suffix}</span> : null}
      </div>
      {error
        ? <p style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--text-body-s-size)", color: "var(--text-danger)" }}><Icon name="warning-circle" size={14} />{error}</p>
        : hint ? <p style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)" }}>{hint}</p> : null}
    </div>
  );
}
