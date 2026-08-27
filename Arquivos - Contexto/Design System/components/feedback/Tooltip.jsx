import React from "react";

export function Tooltip({ label, placement = "top", children, style, ...rest }) {
  const [show, setShow] = React.useState(false);
  const pos = {
    top: { bottom: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)" },
    bottom: { top: "calc(100% + 6px)", left: "50%", transform: "translateX(-50%)" },
    left: { right: "calc(100% + 6px)", top: "50%", transform: "translateY(-50%)" },
    right: { left: "calc(100% + 6px)", top: "50%", transform: "translateY(-50%)" }
  }[placement];
  return (
    <span
      style={{ position: "relative", display: "inline-flex", ...style }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)} onBlur={() => setShow(false)}
      {...rest}
    >
      {children}
      {show ? (
        <span
          role="tooltip"
          style={{
            position: "absolute", zIndex: 60, ...pos,
            padding: "6px 9px", background: "var(--surface-inverse)", color: "var(--text-inverse)",
            fontSize: "12.5px", lineHeight: 1.35, fontWeight: "var(--weight-medium)",
            borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow-popover)",
            whiteSpace: "nowrap", pointerEvents: "none"
          }}
        >{label}</span>
      ) : null}
    </span>
  );
}
