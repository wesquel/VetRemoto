import React from "react";
import { Icon } from "./Icon.jsx";

const iconButtonSizeMap = { s: { box: 32, icon: 16 }, m: { box: 40, icon: 18 }, l: { box: 48, icon: 22 } };
const iconButtonToneMap = {
  neutral: { fg: "var(--text-body)", bg: "transparent", hover: "var(--n-100)" },
  brand: { fg: "var(--text-brand)", bg: "transparent", hover: "var(--action-ghost-hover)" },
  solid: { fg: "var(--text-on-brand)", bg: "var(--action-primary)", hover: "var(--action-primary-hover)" },
  danger: { fg: "var(--red-500)", bg: "transparent", hover: "var(--red-50)" },
  onMedia: { fg: "#fff", bg: "rgb(255 255 255 / .14)", hover: "rgb(255 255 255 / .26)" }
};

export function IconButton({ icon, label, size = "m", tone = "neutral", shape = "square", disabled = false, onClick, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const s = iconButtonSizeMap[size] || iconButtonSizeMap.m;
  const t = iconButtonToneMap[tone] || iconButtonToneMap.neutral;
  return (
    <button
      type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        width: s.box, height: s.box, flex: "none",
        color: disabled ? "var(--action-disabled-text)" : t.fg,
        background: disabled ? "transparent" : hover ? t.hover : t.bg,
        border: "1px solid transparent", borderRadius: shape === "round" ? "var(--radius-pill)" : "var(--radius-control)",
        cursor: disabled ? "not-allowed" : "pointer", transition: "var(--transition-control)", ...style
      }}
      {...rest}
    >
      <Icon name={icon} size={s.icon} />
    </button>
  );
}
