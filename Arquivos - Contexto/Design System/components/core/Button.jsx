import React from "react";
import { Icon } from "./Icon.jsx";

const buttonSizeMap = {
  s: { h: "var(--control-height-s)", px: "var(--control-pad-x-s)", fs: "13.5px", gap: "6px", icon: 15 },
  m: { h: "var(--control-height-m)", px: "var(--control-pad-x-m)", fs: "15px", gap: "8px", icon: 17 },
  l: { h: "var(--control-height-l)", px: "var(--control-pad-x-l)", fs: "16.5px", gap: "10px", icon: 19 }
};
const buttonVariantMap = {
  primary: { bg: "var(--action-primary)", hover: "var(--action-primary-hover)", active: "var(--action-primary-active)", fg: "var(--text-on-brand)", bd: "transparent" },
  secondary: { bg: "var(--action-secondary)", hover: "var(--action-secondary-hover)", active: "var(--n-100)", fg: "var(--text-strong)", bd: "var(--border-default)" },
  ghost: { bg: "transparent", hover: "var(--action-ghost-hover)", active: "var(--teal-100)", fg: "var(--text-brand)", bd: "transparent" },
  danger: { bg: "var(--red-500)", hover: "var(--red-700)", active: "var(--red-700)", fg: "#fff", bd: "transparent" }
};

export function Button({ variant = "primary", size = "m", iconLeft, iconRight, loading = false, disabled = false, fullWidth = false, type = "button", onClick, children, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const s = buttonSizeMap[size] || buttonSizeMap.m;
  const v = buttonVariantMap[variant] || buttonVariantMap.primary;
  const off = disabled || loading;
  const bg = off ? (variant === "ghost" || variant === "secondary" ? "var(--action-secondary)" : "var(--action-disabled)") : press ? v.active : hover ? v.hover : v.bg;
  return (
    <button
      type={type}
      disabled={off}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setPress(false); }}
      onMouseDown={() => setPress(true)}
      onMouseUp={() => setPress(false)}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: s.gap,
        minHeight: s.h, padding: `0 ${s.px}`, width: fullWidth ? "100%" : undefined,
        fontFamily: "var(--font-sans)", fontSize: s.fs, fontWeight: "var(--weight-semibold)", letterSpacing: "-0.004em",
        color: off ? "var(--action-disabled-text)" : v.fg, background: bg,
        border: `1px solid ${off ? "var(--border-default)" : v.bd}`, borderRadius: "var(--radius-control)",
        boxShadow: variant === "secondary" && !off ? "var(--shadow-1)" : "none",
        cursor: off ? "not-allowed" : "pointer", whiteSpace: "nowrap",
        transform: press && !off ? `scale(var(--press-scale))` : "none",
        transition: "var(--transition-control), transform var(--duration-instant) var(--ease-standard)",
        ...style
      }}
      {...rest}
    >
      {loading ? <Icon name="circle-notch" size={s.icon} style={{ animation: "halden-spin 700ms linear infinite" }} /> : iconLeft ? <Icon name={iconLeft} size={s.icon} /> : null}
      {children}
      {iconRight && !loading ? <Icon name={iconRight} size={s.icon} /> : null}
      <style>{"@keyframes halden-spin{to{transform:rotate(360deg)}}"}</style>
    </button>
  );
}
