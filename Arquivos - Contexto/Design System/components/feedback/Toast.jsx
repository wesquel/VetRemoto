import React from "react";
import { Icon } from "../core/Icon.jsx";
import { IconButton } from "../core/IconButton.jsx";

const toastToneMap = {
  info: { icon: "info", fg: "var(--blu-700)", bg: "var(--surface-info-subtle)", bd: "var(--blu-100)" },
  success: { icon: "check-circle", fg: "var(--text-success)", bg: "var(--surface-success-subtle)", bd: "var(--grn-100)" },
  warning: { icon: "warning", fg: "var(--text-warning)", bg: "var(--amber-50)", bd: "var(--amber-100)" },
  danger: { icon: "warning-circle", fg: "var(--text-danger)", bg: "var(--surface-danger-subtle)", bd: "var(--red-100)" }
};

export function Toast({ tone = "info", title, message, action, onDismiss, inline = false, style, ...rest }) {
  const t = toastToneMap[tone] || toastToneMap.info;
  return (
    <div
      role="status"
      style={{
        display: "flex", alignItems: "flex-start", gap: "var(--space-5)",
        padding: "var(--space-5) var(--space-6)", background: t.bg,
        border: `1px solid ${t.bd}`, borderRadius: "var(--radius-card)",
        boxShadow: inline ? "none" : "var(--shadow-popover)",
        maxWidth: inline ? undefined : 420, ...style
      }}
      {...rest}
    >
      <Icon name={t.icon} size={18} color={t.fg} style={{ marginTop: 1 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
        {title ? <p style={{ fontSize: "var(--text-body-m-size)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>{title}</p> : null}
        {message ? <p style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-body)" }}>{message}</p> : null}
        {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
      </div>
      {onDismiss ? <IconButton icon="x" label="Dismiss" size="s" onClick={onDismiss} /> : null}
    </div>
  );
}
