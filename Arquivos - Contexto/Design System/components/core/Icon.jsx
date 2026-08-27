import React from "react";

const iconWeights = { thin: "ph-thin", light: "ph-light", regular: "ph", bold: "ph-bold", fill: "ph-fill", duotone: "ph-duotone" };

/* Wrapper around the Phosphor Icons web font (loaded from CDN by the host page).
   Intentional addition: the brand has no in-house glyph set, so every icon in
   this system routes through one family at one weight. */
export function Icon({ name, size = 18, weight = "regular", color = "currentColor", label, style, ...rest }) {
  const cls = iconWeights[weight] || iconWeights.regular;
  return (
    <i
      className={`${cls} ph-${name}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      style={{ fontSize: typeof size === "number" ? `${size}px` : size, color, lineHeight: 1, display: "inline-flex", flex: "none", ...style }}
      {...rest}
    ></i>
  );
}
