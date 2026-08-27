import React from "react";

export function Radio({ name, options = [], value, onChange, label, layout = "column", disabled = false, style, ...rest }) {
  return (
    <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10, ...style }} {...rest}>
      {label ? <legend style={{ padding: 0, marginBottom: 2, fontSize: "var(--text-label-size)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>{label}</legend> : null}
      <div style={{ display: "flex", flexDirection: layout === "row" ? "row" : "column", gap: layout === "row" ? "var(--space-8)" : "var(--space-5)", flexWrap: "wrap" }}>
        {options.map(o => {
          const on = value === o.value;
          const off = disabled || o.disabled;
          return (
            <label key={o.value} style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: off ? "not-allowed" : "pointer" }}>
              <input
                type="radio" name={name} value={o.value} checked={on} disabled={off}
                onChange={() => onChange && onChange(o.value)}
                style={{ position: "absolute", opacity: 0, width: 1, height: 1 }}
              />
              <span
                aria-hidden="true"
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, flex: "none", marginTop: 1,
                  borderRadius: "var(--radius-pill)", background: "var(--surface-card)",
                  border: `1px solid ${off ? "var(--border-default)" : on ? "var(--action-primary)" : "var(--border-strong)"}`,
                  transition: "var(--transition-control)"
                }}
              >
                {on ? <span style={{ width: 10, height: 10, borderRadius: "var(--radius-pill)", background: off ? "var(--action-disabled-text)" : "var(--action-primary)" }}></span> : null}
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: "var(--text-body-m-size)", color: off ? "var(--action-disabled-text)" : "var(--text-strong)" }}>{o.label}</span>
                {o.description ? <span style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)" }}>{o.description}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
