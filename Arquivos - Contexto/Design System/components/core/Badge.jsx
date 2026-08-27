import React from "react";
import { Icon } from "./Icon.jsx";

const badgeToneMap = {
  confirmed: { fg: "var(--status-confirmed-fg)", bg: "var(--status-confirmed-bg)" },
  pending: { fg: "var(--status-pending-fg)", bg: "var(--status-pending-bg)" },
  urgent: { fg: "var(--status-urgent-fg)", bg: "var(--status-urgent-bg)" },
  live: { fg: "var(--status-live-fg)", bg: "var(--status-live-bg)" },
  neutral: { fg: "var(--status-neutral-fg)", bg: "var(--status-neutral-bg)" }
};

export function Badge({ tone = "neutral", icon, dot = false, size = "m", children, style, ...rest }) {
  const t = badgeToneMap[tone] || badgeToneMap.neutral;
  const small = size === "s";
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: small ? 4 : 6,
        height: small ? 20 : 24, padding: small ? "0 8px" : "0 10px",
        fontSize: small ? "11.5px" : "12.5px", fontWeight: "var(--weight-semibold)", letterSpacing: "0.005em",
        color: t.fg, background: t.bg, borderRadius: "var(--radius-badge)", whiteSpace: "nowrap", ...style
      }}
      {...rest}
    >
      {dot ? <span style={{ width: 6, height: 6, borderRadius: "var(--radius-pill)", background: t.fg, flex: "none" }}></span> : null}
      {icon ? <Icon name={icon} size={small ? 12 : 14} /> : null}
      {children}
    </span>
  );
}
