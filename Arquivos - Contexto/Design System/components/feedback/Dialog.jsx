import React from "react";
import { IconButton } from "../core/IconButton.jsx";

export function Dialog({ open = false, title, description, onClose, footer, width = 480, tone = "default", children, style, ...rest }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape" && onClose) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--space-6)", background: "var(--surface-overlay)", backdropFilter: "blur(2px)" }}
    >
      <div
        role="dialog" aria-modal="true" aria-label={title}
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: width, background: "var(--surface-card)",
          border: tone === "danger" ? "1px solid var(--red-100)" : "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-sheet)", boxShadow: "var(--shadow-modal)",
          animation: "halden-dialog-in var(--duration-default) var(--ease-entrance)", ...style
        }}
        {...rest}
      >
        <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "var(--space-6)", padding: "var(--space-8) var(--space-8) var(--space-5)" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {title ? <h2 style={{ fontSize: "var(--text-title-m-size)", lineHeight: "var(--text-title-m-lh)", letterSpacing: "var(--text-title-m-track)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>{title}</h2> : null}
            {description ? <p style={{ fontSize: "var(--text-body-m-size)", color: "var(--text-body)", maxWidth: "52ch" }}>{description}</p> : null}
          </div>
          {onClose ? <IconButton icon="x" label="Close" size="s" onClick={onClose} /> : null}
        </header>
        {children ? <div style={{ padding: "0 var(--space-8) var(--space-6)" }}>{children}</div> : null}
        {footer ? <footer style={{ display: "flex", justifyContent: "flex-end", gap: "var(--gap-tight)", padding: "var(--space-6) var(--space-8)", borderTop: "1px solid var(--border-subtle)", background: "var(--surface-sunken)", borderRadius: "0 0 var(--radius-sheet) var(--radius-sheet)" }}>{footer}</footer> : null}
      </div>
      <style>{"@keyframes halden-dialog-in{from{opacity:0;transform:translateY(8px) scale(.99)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){[role=dialog]{animation:none!important}}"}</style>
    </div>
  );
}
