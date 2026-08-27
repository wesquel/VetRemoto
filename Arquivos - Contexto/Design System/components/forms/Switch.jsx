import React from "react";

export function Switch({ label, description, checked = false, onChange, disabled = false, id, style, ...rest }) {
  const switchId = id || React.useId();
  return (
    <label htmlFor={switchId} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "var(--space-6)", cursor: disabled ? "not-allowed" : "pointer", ...style }}>
      {(label || description) ? (
        <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {label ? <span style={{ fontSize: "var(--text-body-m-size)", fontWeight: "var(--weight-medium)", color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)" }}>{label}</span> : null}
          {description ? <span style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)", maxWidth: "48ch" }}>{description}</span> : null}
        </span>
      ) : null}
      <input
        id={switchId} type="checkbox" role="switch" checked={checked} onChange={onChange} disabled={disabled}
        style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} {...rest}
      />
      <span
        aria-hidden="true"
        style={{
          position: "relative", display: "inline-flex", alignItems: "center", flex: "none",
          width: 42, height: 24, borderRadius: "var(--radius-pill)", marginTop: 1,
          background: disabled ? "var(--action-disabled)" : checked ? "var(--action-primary)" : "var(--n-300)",
          transition: "background-color var(--duration-fast) var(--ease-standard)"
        }}
      >
        <span style={{
          position: "absolute", left: checked ? 21 : 3, width: 18, height: 18, borderRadius: "var(--radius-pill)",
          background: "#fff", boxShadow: "var(--shadow-1)",
          transition: "left var(--duration-fast) var(--ease-standard)"
        }}></span>
      </span>
    </label>
  );
}
