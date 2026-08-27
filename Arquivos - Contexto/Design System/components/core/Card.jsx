import React from "react";

export function Card({ title, subtitle, action, footer, padding = "default", tone = "default", interactive = false, onClick, children, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const pad = padding === "none" ? 0 : padding === "compact" ? "var(--space-6)" : padding === "loose" ? "var(--card-pad-l)" : "var(--card-pad)";
  const toned = tone === "brand";
  return (
    <section
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex", flexDirection: "column",
        background: toned ? "var(--surface-brand-subtle)" : "var(--surface-card)",
        border: `1px solid ${toned ? "var(--teal-100)" : "var(--border-subtle)"}`,
        borderRadius: "var(--radius-card)",
        boxShadow: interactive && hover ? "var(--shadow-2)" : "var(--shadow-card)",
        transform: interactive && hover ? "translateY(-1px)" : "none",
        cursor: interactive ? "pointer" : "default",
        transition: "box-shadow var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard)",
        overflow: "hidden", ...style
      }}
      {...rest}
    >
      {(title || action) ? (
        <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "var(--gap-default)", padding: `var(--space-6) ${pad === 0 ? "var(--card-pad)" : pad} ${children ? "var(--space-5)" : "var(--space-6)"}` }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {title ? <h3 style={{ fontSize: "var(--text-title-s-size)", lineHeight: "var(--text-title-s-lh)", letterSpacing: "var(--text-title-s-track)", fontWeight: "var(--weight-semibold)", color: "var(--text-strong)" }}>{title}</h3> : null}
            {subtitle ? <p style={{ fontSize: "var(--text-body-s-size)", color: "var(--text-muted)" }}>{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children ? <div style={{ padding: (title || action) ? `0 ${pad === 0 ? "var(--card-pad)" : pad} ${pad === 0 ? "var(--card-pad)" : pad}` : pad, flex: 1 }}>{children}</div> : null}
      {footer ? <footer style={{ padding: `var(--space-5) ${pad === 0 ? "var(--card-pad)" : pad}`, borderTop: "1px solid var(--border-subtle)", background: "var(--surface-sunken)" }}>{footer}</footer> : null}
    </section>
  );
}
