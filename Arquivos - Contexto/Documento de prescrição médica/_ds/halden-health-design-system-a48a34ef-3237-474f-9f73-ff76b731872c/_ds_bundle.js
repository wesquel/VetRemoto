/* @ds-bundle: {"format":4,"namespace":"HaldenHealthDesignSystem_a48a34","components":[{"name":"Badge","sourcePath":"components/core/Badge.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Card","sourcePath":"components/core/Card.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"Tag","sourcePath":"components/core/Tag.jsx"},{"name":"Dialog","sourcePath":"components/feedback/Dialog.jsx"},{"name":"Toast","sourcePath":"components/feedback/Toast.jsx"},{"name":"Tooltip","sourcePath":"components/feedback/Tooltip.jsx"},{"name":"Checkbox","sourcePath":"components/forms/Checkbox.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"Radio","sourcePath":"components/forms/Radio.jsx"},{"name":"Select","sourcePath":"components/forms/Select.jsx"},{"name":"Switch","sourcePath":"components/forms/Switch.jsx"},{"name":"Tabs","sourcePath":"components/navigation/Tabs.jsx"}],"sourceHashes":{"components/core/Badge.jsx":"f2a429d6bad3","components/core/Button.jsx":"2ee581178146","components/core/Card.jsx":"856086d3158f","components/core/Icon.jsx":"5baf5a020359","components/core/IconButton.jsx":"938cf2937a0d","components/core/Tag.jsx":"c2dde0ed8f93","components/feedback/Dialog.jsx":"4f99295fc028","components/feedback/Toast.jsx":"6eb755cd869f","components/feedback/Tooltip.jsx":"eef244d030b8","components/forms/Checkbox.jsx":"84c332d56bff","components/forms/Input.jsx":"68fdc2370b8e","components/forms/Radio.jsx":"4af2bc7df2fc","components/forms/Select.jsx":"67c9e2a3e5da","components/forms/Switch.jsx":"3ff48cd3e1da","components/navigation/Tabs.jsx":"6ef425d0c5a7","ui_kits/clinician-console/ConsoleShell.jsx":"01409035647a","ui_kits/clinician-console/ConsultationScreen.jsx":"a36eed699334","ui_kits/clinician-console/PatientScreen.jsx":"a6e6caf169b8","ui_kits/clinician-console/ResultsScreen.jsx":"2b4a2fd65ab7","ui_kits/clinician-console/ScheduleScreen.jsx":"db5fa90e6882","ui_kits/clinician-console/app.jsx":"561ed5500356","ui_kits/marketing-site/Chrome.jsx":"ed410e91f388","ui_kits/marketing-site/Hero.jsx":"40e5a60a6f27","ui_kits/marketing-site/Sections.jsx":"d912a2a55536","ui_kits/marketing-site/site.jsx":"d9f5b1fdb8d5","ui_kits/patient-app/AccountScreen.jsx":"7a738699c8b1","ui_kits/patient-app/BookingScreen.jsx":"0142747c9972","ui_kits/patient-app/ConsultScreen.jsx":"2f2e2664fd4e","ui_kits/patient-app/HomeScreen.jsx":"6779a38ecf44","ui_kits/patient-app/RecordsScreen.jsx":"343b15cf78c7","ui_kits/patient-app/Shell.jsx":"57b81870fc9f","ui_kits/patient-app/app.jsx":"636467cbc4f6"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.HaldenHealthDesignSystem_a48a34 = window.HaldenHealthDesignSystem_a48a34 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/core/Card.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Card({
  title,
  subtitle,
  action,
  footer,
  padding = "default",
  tone = "default",
  interactive = false,
  onClick,
  children,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const pad = padding === "none" ? 0 : padding === "compact" ? "var(--space-6)" : padding === "loose" ? "var(--card-pad-l)" : "var(--card-pad)";
  const toned = tone === "brand";
  return /*#__PURE__*/React.createElement("section", _extends({
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      display: "flex",
      flexDirection: "column",
      background: toned ? "var(--surface-brand-subtle)" : "var(--surface-card)",
      border: `1px solid ${toned ? "var(--teal-100)" : "var(--border-subtle)"}`,
      borderRadius: "var(--radius-card)",
      boxShadow: interactive && hover ? "var(--shadow-2)" : "var(--shadow-card)",
      transform: interactive && hover ? "translateY(-1px)" : "none",
      cursor: interactive ? "pointer" : "default",
      transition: "box-shadow var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard)",
      overflow: "hidden",
      ...style
    }
  }, rest), title || action ? /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "var(--gap-default)",
      padding: `var(--space-6) ${pad === 0 ? "var(--card-pad)" : pad} ${children ? "var(--space-5)" : "var(--space-6)"}`
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, title ? /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: "var(--text-title-s-size)",
      lineHeight: "var(--text-title-s-lh)",
      letterSpacing: "var(--text-title-s-track)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, title) : null, subtitle ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-muted)"
    }
  }, subtitle) : null), action) : null, children ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: title || action ? `0 ${pad === 0 ? "var(--card-pad)" : pad} ${pad === 0 ? "var(--card-pad)" : pad}` : pad,
      flex: 1
    }
  }, children) : null, footer ? /*#__PURE__*/React.createElement("footer", {
    style: {
      padding: `var(--space-5) ${pad === 0 ? "var(--card-pad)" : pad}`,
      borderTop: "1px solid var(--border-subtle)",
      background: "var(--surface-sunken)"
    }
  }, footer) : null);
}
Object.assign(__ds_scope, { Card });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Card.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const iconWeights = {
  thin: "ph-thin",
  light: "ph-light",
  regular: "ph",
  bold: "ph-bold",
  fill: "ph-fill",
  duotone: "ph-duotone"
};

/* Wrapper around the Phosphor Icons web font (loaded from CDN by the host page).
   Intentional addition: the brand has no in-house glyph set, so every icon in
   this system routes through one family at one weight. */
function Icon({
  name,
  size = 18,
  weight = "regular",
  color = "currentColor",
  label,
  style,
  ...rest
}) {
  const cls = iconWeights[weight] || iconWeights.regular;
  return /*#__PURE__*/React.createElement("i", _extends({
    className: `${cls} ph-${name}`,
    "aria-hidden": label ? undefined : true,
    "aria-label": label,
    role: label ? "img" : undefined,
    style: {
      fontSize: typeof size === "number" ? `${size}px` : size,
      color,
      lineHeight: 1,
      display: "inline-flex",
      flex: "none",
      ...style
    }
  }, rest));
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/core/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const badgeToneMap = {
  confirmed: {
    fg: "var(--status-confirmed-fg)",
    bg: "var(--status-confirmed-bg)"
  },
  pending: {
    fg: "var(--status-pending-fg)",
    bg: "var(--status-pending-bg)"
  },
  urgent: {
    fg: "var(--status-urgent-fg)",
    bg: "var(--status-urgent-bg)"
  },
  live: {
    fg: "var(--status-live-fg)",
    bg: "var(--status-live-bg)"
  },
  neutral: {
    fg: "var(--status-neutral-fg)",
    bg: "var(--status-neutral-bg)"
  }
};
function Badge({
  tone = "neutral",
  icon,
  dot = false,
  size = "m",
  children,
  style,
  ...rest
}) {
  const t = badgeToneMap[tone] || badgeToneMap.neutral;
  const small = size === "s";
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: small ? 4 : 6,
      height: small ? 20 : 24,
      padding: small ? "0 8px" : "0 10px",
      fontSize: small ? "11.5px" : "12.5px",
      fontWeight: "var(--weight-semibold)",
      letterSpacing: "0.005em",
      color: t.fg,
      background: t.bg,
      borderRadius: "var(--radius-badge)",
      whiteSpace: "nowrap",
      ...style
    }
  }, rest), dot ? /*#__PURE__*/React.createElement("span", {
    style: {
      width: 6,
      height: 6,
      borderRadius: "var(--radius-pill)",
      background: t.fg,
      flex: "none"
    }
  }) : null, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: small ? 12 : 14
  }) : null, children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Badge.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const buttonSizeMap = {
  s: {
    h: "var(--control-height-s)",
    px: "var(--control-pad-x-s)",
    fs: "13.5px",
    gap: "6px",
    icon: 15
  },
  m: {
    h: "var(--control-height-m)",
    px: "var(--control-pad-x-m)",
    fs: "15px",
    gap: "8px",
    icon: 17
  },
  l: {
    h: "var(--control-height-l)",
    px: "var(--control-pad-x-l)",
    fs: "16.5px",
    gap: "10px",
    icon: 19
  }
};
const buttonVariantMap = {
  primary: {
    bg: "var(--action-primary)",
    hover: "var(--action-primary-hover)",
    active: "var(--action-primary-active)",
    fg: "var(--text-on-brand)",
    bd: "transparent"
  },
  secondary: {
    bg: "var(--action-secondary)",
    hover: "var(--action-secondary-hover)",
    active: "var(--n-100)",
    fg: "var(--text-strong)",
    bd: "var(--border-default)"
  },
  ghost: {
    bg: "transparent",
    hover: "var(--action-ghost-hover)",
    active: "var(--teal-100)",
    fg: "var(--text-brand)",
    bd: "transparent"
  },
  danger: {
    bg: "var(--red-500)",
    hover: "var(--red-700)",
    active: "var(--red-700)",
    fg: "#fff",
    bd: "transparent"
  }
};
function Button({
  variant = "primary",
  size = "m",
  iconLeft,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  type = "button",
  onClick,
  children,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const s = buttonSizeMap[size] || buttonSizeMap.m;
  const v = buttonVariantMap[variant] || buttonVariantMap.primary;
  const off = disabled || loading;
  const bg = off ? variant === "ghost" || variant === "secondary" ? "var(--action-secondary)" : "var(--action-disabled)" : press ? v.active : hover ? v.hover : v.bg;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    disabled: off,
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false);
      setPress(false);
    },
    onMouseDown: () => setPress(true),
    onMouseUp: () => setPress(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: s.gap,
      minHeight: s.h,
      padding: `0 ${s.px}`,
      width: fullWidth ? "100%" : undefined,
      fontFamily: "var(--font-sans)",
      fontSize: s.fs,
      fontWeight: "var(--weight-semibold)",
      letterSpacing: "-0.004em",
      color: off ? "var(--action-disabled-text)" : v.fg,
      background: bg,
      border: `1px solid ${off ? "var(--border-default)" : v.bd}`,
      borderRadius: "var(--radius-control)",
      boxShadow: variant === "secondary" && !off ? "var(--shadow-1)" : "none",
      cursor: off ? "not-allowed" : "pointer",
      whiteSpace: "nowrap",
      transform: press && !off ? `scale(var(--press-scale))` : "none",
      transition: "var(--transition-control), transform var(--duration-instant) var(--ease-standard)",
      ...style
    }
  }, rest), loading ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "circle-notch",
    size: s.icon,
    style: {
      animation: "halden-spin 700ms linear infinite"
    }
  }) : iconLeft ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: iconLeft,
    size: s.icon
  }) : null, children, iconRight && !loading ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: iconRight,
    size: s.icon
  }) : null, /*#__PURE__*/React.createElement("style", null, "@keyframes halden-spin{to{transform:rotate(360deg)}}"));
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const iconButtonSizeMap = {
  s: {
    box: 32,
    icon: 16
  },
  m: {
    box: 40,
    icon: 18
  },
  l: {
    box: 48,
    icon: 22
  }
};
const iconButtonToneMap = {
  neutral: {
    fg: "var(--text-body)",
    bg: "transparent",
    hover: "var(--n-100)"
  },
  brand: {
    fg: "var(--text-brand)",
    bg: "transparent",
    hover: "var(--action-ghost-hover)"
  },
  solid: {
    fg: "var(--text-on-brand)",
    bg: "var(--action-primary)",
    hover: "var(--action-primary-hover)"
  },
  danger: {
    fg: "var(--red-500)",
    bg: "transparent",
    hover: "var(--red-50)"
  },
  onMedia: {
    fg: "#fff",
    bg: "rgb(255 255 255 / .14)",
    hover: "rgb(255 255 255 / .26)"
  }
};
function IconButton({
  icon,
  label,
  size = "m",
  tone = "neutral",
  shape = "square",
  disabled = false,
  onClick,
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const s = iconButtonSizeMap[size] || iconButtonSizeMap.m;
  const t = iconButtonToneMap[tone] || iconButtonToneMap.neutral;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    "aria-label": label,
    title: label,
    disabled: disabled,
    onClick: onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: s.box,
      height: s.box,
      flex: "none",
      color: disabled ? "var(--action-disabled-text)" : t.fg,
      background: disabled ? "transparent" : hover ? t.hover : t.bg,
      border: "1px solid transparent",
      borderRadius: shape === "round" ? "var(--radius-pill)" : "var(--radius-control)",
      cursor: disabled ? "not-allowed" : "pointer",
      transition: "var(--transition-control)",
      ...style
    }
  }, rest), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: s.icon
  }));
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/core/Tag.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Tag({
  children,
  icon,
  onRemove,
  tone = "default",
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(false);
  const brand = tone === "brand";
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      height: 26,
      padding: onRemove ? "0 4px 0 10px" : "0 10px",
      fontSize: "13px",
      fontWeight: "var(--weight-medium)",
      color: brand ? "var(--text-brand)" : "var(--text-body)",
      background: brand ? "var(--surface-brand-subtle)" : "var(--surface-sunken)",
      border: `1px solid ${brand ? "var(--teal-100)" : "var(--border-subtle)"}`,
      borderRadius: "var(--radius-badge)",
      ...style
    }
  }, rest), icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 14
  }) : null, children, onRemove ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-label": "Remove",
    onClick: onRemove,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 18,
      height: 18,
      border: "none",
      borderRadius: "var(--radius-pill)",
      cursor: "pointer",
      background: hover ? "var(--n-200)" : "transparent",
      color: "var(--text-muted)",
      padding: 0,
      transition: "var(--transition-control)"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 11
  })) : null);
}
Object.assign(__ds_scope, { Tag });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Tag.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Dialog.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Dialog({
  open = false,
  title,
  description,
  onClose,
  footer,
  width = 480,
  tone = "default",
  children,
  style,
  ...rest
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = e => {
      if (e.key === "Escape" && onClose) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return /*#__PURE__*/React.createElement("div", {
    role: "presentation",
    onClick: onClose,
    style: {
      position: "fixed",
      inset: 0,
      zIndex: 100,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "var(--space-6)",
      background: "var(--surface-overlay)",
      backdropFilter: "blur(2px)"
    }
  }, /*#__PURE__*/React.createElement("div", _extends({
    role: "dialog",
    "aria-modal": "true",
    "aria-label": title,
    onClick: e => e.stopPropagation(),
    style: {
      width: "100%",
      maxWidth: width,
      background: "var(--surface-card)",
      border: tone === "danger" ? "1px solid var(--red-100)" : "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-sheet)",
      boxShadow: "var(--shadow-modal)",
      animation: "halden-dialog-in var(--duration-default) var(--ease-entrance)",
      ...style
    }
  }, rest), /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "var(--space-6)",
      padding: "var(--space-8) var(--space-8) var(--space-5)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, title ? /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: "var(--text-title-m-size)",
      lineHeight: "var(--text-title-m-lh)",
      letterSpacing: "var(--text-title-m-track)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, title) : null, description ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-m-size)",
      color: "var(--text-body)",
      maxWidth: "52ch"
    }
  }, description) : null), onClose ? /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    icon: "x",
    label: "Close",
    size: "s",
    onClick: onClose
  }) : null), children ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "0 var(--space-8) var(--space-6)"
    }
  }, children) : null, footer ? /*#__PURE__*/React.createElement("footer", {
    style: {
      display: "flex",
      justifyContent: "flex-end",
      gap: "var(--gap-tight)",
      padding: "var(--space-6) var(--space-8)",
      borderTop: "1px solid var(--border-subtle)",
      background: "var(--surface-sunken)",
      borderRadius: "0 0 var(--radius-sheet) var(--radius-sheet)"
    }
  }, footer) : null), /*#__PURE__*/React.createElement("style", null, "@keyframes halden-dialog-in{from{opacity:0;transform:translateY(8px) scale(.99)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){[role=dialog]{animation:none!important}}"));
}
Object.assign(__ds_scope, { Dialog });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Dialog.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Toast.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const toastToneMap = {
  info: {
    icon: "info",
    fg: "var(--blu-700)",
    bg: "var(--surface-info-subtle)",
    bd: "var(--blu-100)"
  },
  success: {
    icon: "check-circle",
    fg: "var(--text-success)",
    bg: "var(--surface-success-subtle)",
    bd: "var(--grn-100)"
  },
  warning: {
    icon: "warning",
    fg: "var(--text-warning)",
    bg: "var(--amber-50)",
    bd: "var(--amber-100)"
  },
  danger: {
    icon: "warning-circle",
    fg: "var(--text-danger)",
    bg: "var(--surface-danger-subtle)",
    bd: "var(--red-100)"
  }
};
function Toast({
  tone = "info",
  title,
  message,
  action,
  onDismiss,
  inline = false,
  style,
  ...rest
}) {
  const t = toastToneMap[tone] || toastToneMap.info;
  return /*#__PURE__*/React.createElement("div", _extends({
    role: "status",
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: "var(--space-5)",
      padding: "var(--space-5) var(--space-6)",
      background: t.bg,
      border: `1px solid ${t.bd}`,
      borderRadius: "var(--radius-card)",
      boxShadow: inline ? "none" : "var(--shadow-popover)",
      maxWidth: inline ? undefined : 420,
      ...style
    }
  }, rest), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: t.icon,
    size: 18,
    color: t.fg,
    style: {
      marginTop: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 3,
      flex: 1
    }
  }, title ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-m-size)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, title) : null, message ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-body)"
    }
  }, message) : null, action ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, action) : null), onDismiss ? /*#__PURE__*/React.createElement(__ds_scope.IconButton, {
    icon: "x",
    label: "Dismiss",
    size: "s",
    onClick: onDismiss
  }) : null);
}
Object.assign(__ds_scope, { Toast });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Toast.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Tooltip.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Tooltip({
  label,
  placement = "top",
  children,
  style,
  ...rest
}) {
  const [show, setShow] = React.useState(false);
  const pos = {
    top: {
      bottom: "calc(100% + 6px)",
      left: "50%",
      transform: "translateX(-50%)"
    },
    bottom: {
      top: "calc(100% + 6px)",
      left: "50%",
      transform: "translateX(-50%)"
    },
    left: {
      right: "calc(100% + 6px)",
      top: "50%",
      transform: "translateY(-50%)"
    },
    right: {
      left: "calc(100% + 6px)",
      top: "50%",
      transform: "translateY(-50%)"
    }
  }[placement];
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      position: "relative",
      display: "inline-flex",
      ...style
    },
    onMouseEnter: () => setShow(true),
    onMouseLeave: () => setShow(false),
    onFocus: () => setShow(true),
    onBlur: () => setShow(false)
  }, rest), children, show ? /*#__PURE__*/React.createElement("span", {
    role: "tooltip",
    style: {
      position: "absolute",
      zIndex: 60,
      ...pos,
      padding: "6px 9px",
      background: "var(--surface-inverse)",
      color: "var(--text-inverse)",
      fontSize: "12.5px",
      lineHeight: 1.35,
      fontWeight: "var(--weight-medium)",
      borderRadius: "var(--radius-sm)",
      boxShadow: "var(--shadow-popover)",
      whiteSpace: "nowrap",
      pointerEvents: "none"
    }
  }, label) : null);
}
Object.assign(__ds_scope, { Tooltip });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Tooltip.jsx", error: String((e && e.message) || e) }); }

// components/forms/Checkbox.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Checkbox({
  label,
  description,
  checked = false,
  onChange,
  disabled = false,
  id,
  style,
  ...rest
}) {
  const boxId = id || React.useId();
  return /*#__PURE__*/React.createElement("label", {
    htmlFor: boxId,
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 10,
      cursor: disabled ? "not-allowed" : "pointer",
      minHeight: 24,
      ...style
    }
  }, /*#__PURE__*/React.createElement("input", _extends({
    id: boxId,
    type: "checkbox",
    checked: checked,
    onChange: onChange,
    disabled: disabled,
    style: {
      position: "absolute",
      opacity: 0,
      width: 1,
      height: 1
    }
  }, rest)), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 20,
      height: 20,
      flex: "none",
      marginTop: 1,
      background: disabled ? "var(--surface-sunken)" : checked ? "var(--action-primary)" : "var(--surface-card)",
      border: `1px solid ${disabled ? "var(--border-default)" : checked ? "var(--action-primary)" : "var(--border-strong)"}`,
      borderRadius: "var(--radius-sm)",
      color: "#fff",
      transition: "var(--transition-control)"
    }
  }, checked ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "check",
    size: 13,
    weight: "bold"
  }) : null), label || description ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, label ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--text-body-m-size)",
      color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)"
    }
  }, label) : null, description ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-muted)"
    }
  }, description) : null) : null);
}
Object.assign(__ds_scope, { Checkbox });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Checkbox.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
  error,
  iconLeft,
  suffix,
  size = "m",
  multiline = false,
  rows = 4,
  disabled = false,
  required = false,
  id,
  style,
  ...rest
}) {
  const [focus, setFocus] = React.useState(false);
  const inputId = id || React.useId();
  const h = size === "s" ? "var(--control-height-s)" : size === "l" ? "var(--control-height-l)" : "var(--control-height-m)";
  const fieldStyle = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    minHeight: multiline ? undefined : h,
    padding: multiline ? "10px 12px" : "0 12px",
    background: disabled ? "var(--surface-sunken)" : "var(--surface-card)",
    border: `1px solid ${error ? "var(--border-danger)" : focus ? "var(--border-brand)" : "var(--border-default)"}`,
    borderRadius: "var(--radius-control)",
    boxShadow: focus ? "var(--focus-ring)" : "none",
    transition: "var(--transition-control)"
  };
  const bare = {
    flex: 1,
    minWidth: 0,
    border: "none",
    outline: "none",
    background: "transparent",
    fontFamily: "var(--font-sans)",
    fontSize: size === "s" ? "13.5px" : "15px",
    color: "var(--text-strong)",
    resize: multiline ? "vertical" : undefined,
    lineHeight: multiline ? "1.55" : undefined,
    padding: 0
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6,
      ...style
    }
  }, label ? /*#__PURE__*/React.createElement("label", {
    htmlFor: inputId,
    style: {
      fontSize: "var(--text-label-size)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, label, required ? /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--red-500)"
    }
  }, " *") : null) : null, /*#__PURE__*/React.createElement("div", {
    style: fieldStyle
  }, iconLeft ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: iconLeft,
    size: 17,
    color: "var(--text-faint)"
  }) : null, multiline ? /*#__PURE__*/React.createElement("textarea", _extends({
    id: inputId,
    rows: rows,
    value: value,
    onChange: onChange,
    placeholder: placeholder,
    disabled: disabled,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: bare
  }, rest)) : /*#__PURE__*/React.createElement("input", _extends({
    id: inputId,
    type: type,
    value: value,
    onChange: onChange,
    placeholder: placeholder,
    disabled: disabled,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: bare
  }, rest)), suffix ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "13px",
      color: "var(--text-muted)",
      flex: "none"
    }
  }, suffix) : null), error ? /*#__PURE__*/React.createElement("p", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 5,
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-danger)"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "warning-circle",
    size: 14
  }), error) : hint ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-muted)"
    }
  }, hint) : null);
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/Radio.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Radio({
  name,
  options = [],
  value,
  onChange,
  label,
  layout = "column",
  disabled = false,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("fieldset", _extends({
    style: {
      border: "none",
      margin: 0,
      padding: 0,
      display: "flex",
      flexDirection: "column",
      gap: 10,
      ...style
    }
  }, rest), label ? /*#__PURE__*/React.createElement("legend", {
    style: {
      padding: 0,
      marginBottom: 2,
      fontSize: "var(--text-label-size)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, label) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: layout === "row" ? "row" : "column",
      gap: layout === "row" ? "var(--space-8)" : "var(--space-5)",
      flexWrap: "wrap"
    }
  }, options.map(o => {
    const on = value === o.value;
    const off = disabled || o.disabled;
    return /*#__PURE__*/React.createElement("label", {
      key: o.value,
      style: {
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        cursor: off ? "not-allowed" : "pointer"
      }
    }, /*#__PURE__*/React.createElement("input", {
      type: "radio",
      name: name,
      value: o.value,
      checked: on,
      disabled: off,
      onChange: () => onChange && onChange(o.value),
      style: {
        position: "absolute",
        opacity: 0,
        width: 1,
        height: 1
      }
    }), /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 20,
        height: 20,
        flex: "none",
        marginTop: 1,
        borderRadius: "var(--radius-pill)",
        background: "var(--surface-card)",
        border: `1px solid ${off ? "var(--border-default)" : on ? "var(--action-primary)" : "var(--border-strong)"}`,
        transition: "var(--transition-control)"
      }
    }, on ? /*#__PURE__*/React.createElement("span", {
      style: {
        width: 10,
        height: 10,
        borderRadius: "var(--radius-pill)",
        background: off ? "var(--action-disabled-text)" : "var(--action-primary)"
      }
    }) : null), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 2
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "var(--text-body-m-size)",
        color: off ? "var(--action-disabled-text)" : "var(--text-strong)"
      }
    }, o.label), o.description ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "var(--text-body-s-size)",
        color: "var(--text-muted)"
      }
    }, o.description) : null));
  })));
}
Object.assign(__ds_scope, { Radio });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Radio.jsx", error: String((e && e.message) || e) }); }

// components/forms/Select.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Select({
  label,
  value,
  onChange,
  options = [],
  hint,
  error,
  size = "m",
  disabled = false,
  required = false,
  id,
  style,
  ...rest
}) {
  const [focus, setFocus] = React.useState(false);
  const selectId = id || React.useId();
  const h = size === "s" ? "var(--control-height-s)" : size === "l" ? "var(--control-height-l)" : "var(--control-height-m)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6,
      ...style
    }
  }, label ? /*#__PURE__*/React.createElement("label", {
    htmlFor: selectId,
    style: {
      fontSize: "var(--text-label-size)",
      fontWeight: "var(--weight-semibold)",
      color: "var(--text-strong)"
    }
  }, label, required ? /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--red-500)"
    }
  }, " *") : null) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      display: "flex",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("select", _extends({
    id: selectId,
    value: value,
    onChange: onChange,
    disabled: disabled,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: {
      appearance: "none",
      width: "100%",
      minHeight: h,
      padding: "0 36px 0 12px",
      fontFamily: "var(--font-sans)",
      fontSize: size === "s" ? "13.5px" : "15px",
      color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)",
      background: disabled ? "var(--surface-sunken)" : "var(--surface-card)",
      border: `1px solid ${error ? "var(--border-danger)" : focus ? "var(--border-brand)" : "var(--border-default)"}`,
      borderRadius: "var(--radius-control)",
      boxShadow: focus ? "var(--focus-ring)" : "none",
      outline: "none",
      cursor: disabled ? "not-allowed" : "pointer",
      transition: "var(--transition-control)"
    }
  }, rest), options.map(o => /*#__PURE__*/React.createElement("option", {
    key: o.value,
    value: o.value,
    disabled: o.disabled
  }, o.label))), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "caret-down",
    size: 15,
    color: "var(--text-muted)",
    style: {
      position: "absolute",
      right: 12,
      pointerEvents: "none"
    }
  })), error ? /*#__PURE__*/React.createElement("p", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 5,
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-danger)"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "warning-circle",
    size: 14
  }), error) : hint ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-muted)"
    }
  }, hint) : null);
}
Object.assign(__ds_scope, { Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Select.jsx", error: String((e && e.message) || e) }); }

// components/forms/Switch.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Switch({
  label,
  description,
  checked = false,
  onChange,
  disabled = false,
  id,
  style,
  ...rest
}) {
  const switchId = id || React.useId();
  return /*#__PURE__*/React.createElement("label", {
    htmlFor: switchId,
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "var(--space-6)",
      cursor: disabled ? "not-allowed" : "pointer",
      ...style
    }
  }, label || description ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, label ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--text-body-m-size)",
      fontWeight: "var(--weight-medium)",
      color: disabled ? "var(--action-disabled-text)" : "var(--text-strong)"
    }
  }, label) : null, description ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "var(--text-body-s-size)",
      color: "var(--text-muted)",
      maxWidth: "48ch"
    }
  }, description) : null) : null, /*#__PURE__*/React.createElement("input", _extends({
    id: switchId,
    type: "checkbox",
    role: "switch",
    checked: checked,
    onChange: onChange,
    disabled: disabled,
    style: {
      position: "absolute",
      opacity: 0,
      width: 1,
      height: 1
    }
  }, rest)), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: "relative",
      display: "inline-flex",
      alignItems: "center",
      flex: "none",
      width: 42,
      height: 24,
      borderRadius: "var(--radius-pill)",
      marginTop: 1,
      background: disabled ? "var(--action-disabled)" : checked ? "var(--action-primary)" : "var(--n-300)",
      transition: "background-color var(--duration-fast) var(--ease-standard)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      left: checked ? 21 : 3,
      width: 18,
      height: 18,
      borderRadius: "var(--radius-pill)",
      background: "#fff",
      boxShadow: "var(--shadow-1)",
      transition: "left var(--duration-fast) var(--ease-standard)"
    }
  })));
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Switch.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Tabs.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Tabs({
  items = [],
  value,
  onChange,
  variant = "underline",
  size = "m",
  style,
  ...rest
}) {
  const [hover, setHover] = React.useState(null);
  const seg = variant === "segmented";
  const fs = size === "s" ? "13.5px" : "15px";
  return /*#__PURE__*/React.createElement("div", _extends({
    role: "tablist",
    style: {
      display: "flex",
      alignItems: "center",
      gap: seg ? 2 : "var(--space-7)",
      padding: seg ? 3 : 0,
      background: seg ? "var(--surface-sunken)" : "transparent",
      border: seg ? "1px solid var(--border-subtle)" : "none",
      borderBottom: seg ? "1px solid var(--border-subtle)" : "1px solid var(--border-subtle)",
      borderRadius: seg ? "var(--radius-control)" : 0,
      ...style
    }
  }, rest), items.map(it => {
    const on = value === it.value;
    const hot = hover === it.value;
    return /*#__PURE__*/React.createElement("button", {
      key: it.value,
      role: "tab",
      "aria-selected": on,
      type: "button",
      onClick: () => onChange && onChange(it.value),
      onMouseEnter: () => setHover(it.value),
      onMouseLeave: () => setHover(null),
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        minHeight: seg ? 30 : size === "s" ? 34 : 40,
        padding: seg ? "0 12px" : "0 0 2px",
        fontFamily: "var(--font-sans)",
        fontSize: fs,
        fontWeight: on ? "var(--weight-semibold)" : "var(--weight-medium)",
        color: on ? seg ? "var(--text-strong)" : "var(--text-brand)" : hot ? "var(--text-body)" : "var(--text-muted)",
        background: seg ? on ? "var(--surface-card)" : "transparent" : "transparent",
        border: "none",
        borderRadius: seg ? "var(--radius-sm)" : 0,
        boxShadow: seg && on ? "var(--shadow-1)" : "none",
        borderBottom: seg ? "none" : `2px solid ${on ? "var(--action-primary)" : "transparent"}`,
        marginBottom: seg ? 0 : -1,
        cursor: "pointer",
        transition: "var(--transition-control)",
        whiteSpace: "nowrap"
      }
    }, it.icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
      name: it.icon,
      size: size === "s" ? 15 : 17
    }) : null, it.label, it.count != null ? /*#__PURE__*/React.createElement("span", {
      className: "tabular",
      style: {
        minWidth: 20,
        padding: "1px 6px",
        fontSize: "11.5px",
        fontWeight: "var(--weight-semibold)",
        color: on ? "var(--text-brand)" : "var(--text-muted)",
        background: on ? "var(--teal-50)" : "var(--n-100)",
        borderRadius: "var(--radius-pill)"
      }
    }, it.count) : null);
  }));
}
Object.assign(__ds_scope, { Tabs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Tabs.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/ConsoleShell.jsx
try { (() => {
const DS = window.HaldenHealthDesignSystem_a48a34;
const consoleNav = [{
  key: "schedule",
  icon: "calendar-dot",
  label: "Schedule",
  count: 11
}, {
  key: "patients",
  icon: "users-three",
  label: "Patients"
}, {
  key: "results",
  icon: "test-tube",
  label: "Results",
  count: 4
}, {
  key: "messages",
  icon: "chat-circle-text",
  label: "Messages",
  count: 2
}, {
  key: "letters",
  icon: "file-text",
  label: "Letters"
}];
function Sidebar({
  view,
  onView
}) {
  const [hover, setHover] = React.useState(null);
  return /*#__PURE__*/React.createElement("aside", {
    style: {
      width: 248,
      flex: "none",
      background: "var(--surface-inverse)",
      display: "flex",
      flexDirection: "column",
      padding: "18px 12px 14px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 9,
      padding: "0 10px 20px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "17px",
      fontWeight: 600,
      letterSpacing: "-0.015em",
      color: "#fff"
    }
  }, "Halden ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--teal-300)"
    }
  }, "Health"))), /*#__PURE__*/React.createElement("p", {
    style: {
      padding: "0 10px 8px",
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "rgb(255 255 255 / .45)"
    }
  }, "Clinic"), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, consoleNav.map(n => {
    const on = view === n.key,
      hot = hover === n.key;
    return /*#__PURE__*/React.createElement("button", {
      key: n.key,
      type: "button",
      onClick: () => onView(n.key),
      onMouseEnter: () => setHover(n.key),
      onMouseLeave: () => setHover(null),
      style: {
        display: "flex",
        alignItems: "center",
        gap: 10,
        minHeight: 38,
        padding: "0 10px",
        border: "none",
        cursor: "pointer",
        background: on ? "rgb(255 255 255 / .12)" : hot ? "rgb(255 255 255 / .06)" : "transparent",
        color: on ? "#fff" : "rgb(255 255 255 / .74)",
        borderRadius: "var(--radius-control)",
        fontSize: "14.5px",
        fontWeight: on ? 600 : 500,
        transition: "var(--transition-control)"
      }
    }, /*#__PURE__*/React.createElement(DS.Icon, {
      name: n.icon,
      size: 18
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        textAlign: "left"
      }
    }, n.label), n.count ? /*#__PURE__*/React.createElement("span", {
      className: "tabular",
      style: {
        padding: "1px 7px",
        fontSize: "11.5px",
        fontWeight: 600,
        borderRadius: "var(--radius-pill)",
        background: on ? "var(--teal-300)" : "rgb(255 255 255 / .14)",
        color: on ? "var(--teal-900)" : "#fff"
      }
    }, n.count) : null);
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "auto",
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "12px 10px 0",
      borderTop: "1px solid var(--border-inverse)"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-krogh/120/120",
    alt: "Dr Tobias Krogh",
    style: {
      width: 34,
      height: 34,
      borderRadius: "var(--radius-pill)",
      objectFit: "cover"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      fontWeight: 600,
      color: "#fff"
    }
  }, "Dr Tobias Krogh"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "rgb(255 255 255 / .6)"
    }
  }, "General practice")), /*#__PURE__*/React.createElement(DS.IconButton, {
    icon: "gear",
    label: "Settings",
    size: "s",
    tone: "onMedia"
  })));
}
function TopBar({
  title,
  subtitle,
  actions,
  tabs
}) {
  return /*#__PURE__*/React.createElement("header", {
    style: {
      padding: "18px 28px 0",
      background: "var(--surface-card)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: "var(--text-title-l-size)",
      lineHeight: "var(--text-title-l-lh)",
      letterSpacing: "var(--text-title-l-track)",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, title), subtitle ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-muted)",
      marginTop: 3
    }
  }, subtitle) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, actions)), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, tabs));
}
function ConsoleAvatar({
  seed,
  size = 36,
  name
}) {
  return /*#__PURE__*/React.createElement("img", {
    src: `https://picsum.photos/seed/${seed}/120/120`,
    alt: name || "",
    style: {
      width: size,
      height: size,
      borderRadius: "var(--radius-pill)",
      objectFit: "cover",
      flex: "none"
    }
  });
}
function Panel({
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: "auto",
      padding: "22px 28px 28px",
      display: "flex",
      flexDirection: "column",
      gap: 18,
      ...style
    }
  }, children);
}
Object.assign(window, {
  DS,
  Sidebar,
  TopBar,
  ConsoleAvatar,
  Panel
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/ConsoleShell.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/ConsultationScreen.jsx
try { (() => {
const {
  Button,
  Badge,
  Icon,
  IconButton,
  Input,
  Tabs,
  Tag,
  Dialog,
  Tooltip,
  Checkbox
} = window.HaldenHealthDesignSystem_a48a34;
function ConsultationScreen({
  onEnd
}) {
  const [muted, setMuted] = React.useState(false);
  const [notes, setNotes] = React.useState("Presenting: vitamin D result and BP review.\n\nHome BP mean 128/78 over 21 readings. No dizziness, no ankle swelling.");
  const [panel, setPanel] = React.useState("notes");
  const [confirmEnd, setConfirmEnd] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(372);
  React.useEffect(() => {
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "grid",
      gridTemplateColumns: "minmax(0,1fr) 400px",
      overflow: "hidden",
      background: "var(--teal-900)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-marit-call/1200/900",
    alt: "Marit Solheim on video",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      filter: "saturate(.95)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: 130,
      background: "var(--scrim-top)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 170,
      background: "var(--scrim-bottom)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "18px 22px"
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "live",
    dot: true
  }, mmss), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "15px",
      fontWeight: 600,
      color: "#fff"
    }
  }, "Marit Solheim, 09:20 video consultation"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "rgb(255 255 255 / .72)"
    }
  }, "Recording off. Encrypted end to end.")), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "0 10px",
      height: 26,
      borderRadius: "var(--radius-pill)",
      background: "rgb(255 255 255 / .16)",
      color: "#fff",
      fontSize: "12.5px",
      fontWeight: 600
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "lock-simple",
    size: 13
  }), "Encrypted")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 22,
      bottom: 96,
      width: 150,
      height: 100,
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      border: "1px solid rgb(255 255 255 / .28)"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-krogh-selfview/300/200",
    alt: "Your camera",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover"
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      marginTop: "auto",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      padding: "0 22px 24px"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: muted ? "microphone-slash" : "microphone",
    label: muted ? "Unmute" : "Mute",
    size: "l",
    shape: "round",
    tone: "onMedia",
    onClick: () => setMuted(!muted)
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "video-camera",
    label: "Turn camera off",
    size: "l",
    shape: "round",
    tone: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "monitor-arrow-up",
    label: "Share screen",
    size: "l",
    shape: "round",
    tone: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "record",
    label: "Start recording",
    size: "l",
    shape: "round",
    tone: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "phone-x",
    label: "End consultation",
    size: "l",
    shape: "round",
    tone: "onMedia",
    onClick: () => setConfirmEnd(true),
    style: {
      background: "var(--red-500)",
      color: "#fff"
    }
  }))), /*#__PURE__*/React.createElement("aside", {
    style: {
      background: "var(--surface-card)",
      borderLeft: "1px solid var(--border-subtle)",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "16px 20px 0"
    }
  }, /*#__PURE__*/React.createElement(Tabs, {
    size: "s",
    value: panel,
    onChange: setPanel,
    items: [{
      value: "notes",
      label: "Notes"
    }, {
      value: "record",
      label: "Record"
    }, {
      value: "chat",
      label: "Chat",
      count: 1
    }]
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: "auto",
      padding: "16px 20px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, panel === "notes" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Input, {
    label: "Consultation note",
    multiline: true,
    rows: 10,
    value: notes,
    onChange: e => setNotes(e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "s",
    iconLeft: "pill"
  }, "Prescribe"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "s",
    iconLeft: "test-tube"
  }, "Order test"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "s",
    iconLeft: "file-text"
  }, "Referral")), /*#__PURE__*/React.createElement(Checkbox, {
    checked: true,
    label: "Share note with patient after sign-off"
  }), /*#__PURE__*/React.createElement(Button, {
    size: "s",
    iconLeft: "check"
  }, "Sign and file note")) : null, panel === "record" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    icon: "heartbeat"
  }, "Hypertension, 2021"), /*#__PURE__*/React.createElement(Tag, {
    icon: "first-aid"
  }, "Penicillin allergy")), [["Vitamin D", "38 nmol/L", "urgent", "Low"], ["Blood pressure, home mean", "128/78 mmHg", "confirmed", "At target"], ["Ramipril 5mg", "Renewed 21 April", "neutral", "Active"]].map(([n, v, tone, s]) => /*#__PURE__*/React.createElement("div", {
    key: n,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "11px 12px",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-card)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, v)), /*#__PURE__*/React.createElement(Badge, {
    tone: tone,
    size: "s"
  }, s))), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost",
    size: "s",
    iconLeft: "folder-simple"
  }, "Open full record")) : null, panel === "chat" ? /*#__PURE__*/React.createElement(React.Fragment, null, [["Marit Solheim", "I have the home readings written down if that helps.", "09:22"], ["You", "Perfect, read them out and I will add them to the note.", "09:23"]].map(([who, msg, t]) => /*#__PURE__*/React.createElement("div", {
    key: t,
    style: {
      alignSelf: who === "You" ? "flex-end" : "flex-start",
      maxWidth: "82%"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "9px 12px",
      borderRadius: "var(--radius-card)",
      background: who === "You" ? "var(--surface-brand)" : "var(--surface-sunken)",
      color: who === "You" ? "#fff" : "var(--text-body)",
      fontSize: "13.5px",
      lineHeight: 1.5
    }
  }, msg), /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontSize: "11px",
      color: "var(--text-faint)",
      marginTop: 3,
      textAlign: who === "You" ? "right" : "left"
    }
  }, who, ", ", t))), /*#__PURE__*/React.createElement(Input, {
    placeholder: "Write a message",
    size: "s",
    style: {
      marginTop: "auto"
    }
  })) : null)), /*#__PURE__*/React.createElement(Dialog, {
    open: confirmEnd,
    tone: "danger",
    width: 420,
    onClose: () => setConfirmEnd(false),
    title: "End the consultation?",
    description: "The draft note stays open so you can sign it afterwards. Marit will be returned to her record.",
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      onClick: () => setConfirmEnd(false)
    }, "Stay in call"), /*#__PURE__*/React.createElement(Button, {
      variant: "danger",
      onClick: onEnd
    }, "End consultation"))
  }));
}
window.ConsultationScreen = ConsultationScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/ConsultationScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/PatientScreen.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Tabs,
  Tag,
  Icon,
  IconButton,
  Input,
  Toast,
  Tooltip,
  Checkbox
} = window.HaldenHealthDesignSystem_a48a34;
const patientResults = [["Haemoglobin", "13.8", "g/dL", "12.0 to 15.5", "confirmed", "Normal"], ["Vitamin D", "38", "nmol/L", "50 to 125", "urgent", "Low"], ["HbA1c", "38", "mmol/mol", "20 to 41", "confirmed", "Normal"], ["LDL cholesterol", "3.1", "mmol/L", "below 3.0", "pending", "Borderline"], ["eGFR", "92", "mL/min", "above 90", "confirmed", "Normal"]];
function PatientScreen({
  patient,
  onBack,
  onStartConsult
}) {
  const [tab, setTab] = React.useState("summary");
  const [note, setNote] = React.useState("Reviewed home BP log, mean 128/78. Continue ramipril 5mg. Vitamin D 38, start colecalciferol 20 micrograms daily, retest in three months.");
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TopBar, {
    title: patient.patient,
    subtitle: `HH-482106 · Born 12 March 1979 · Registered at Kalvebod Clinic`,
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "s",
      iconLeft: "arrow-left",
      onClick: onBack
    }, "Back to schedule"), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "s",
      iconLeft: "file-text"
    }, "Write letter"), /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "video-camera",
      onClick: onStartConsult
    }, "Start consultation")),
    tabs: /*#__PURE__*/React.createElement(Tabs, {
      value: tab,
      onChange: setTab,
      items: [{
        value: "summary",
        label: "Summary"
      }, {
        value: "results",
        label: "Results",
        count: 2
      }, {
        value: "meds",
        label: "Medications"
      }, {
        value: "notes",
        label: "Notes"
      }]
    })
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "grid",
      gridTemplateColumns: "minmax(0,1fr) 340px",
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement(Panel, null, tab === "summary" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Toast, {
    inline: true,
    tone: "warning",
    title: "Vitamin D below reference range",
    message: "38 nmol/L on 2 May, reference 50 to 125. Not yet shared with the patient.",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "s"
    }, "Review and share")
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(Card, {
    title: "Problems",
    padding: "default"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    icon: "heartbeat"
  }, "Hypertension, 2021"), /*#__PURE__*/React.createElement(Tag, {
    icon: "drop"
  }, "Iron deficiency, resolved"), /*#__PURE__*/React.createElement(Tag, {
    icon: "first-aid"
  }, "Penicillin allergy"))), /*#__PURE__*/React.createElement(Card, {
    title: "Home readings",
    subtitle: "Last 30 days",
    padding: "default"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 20
    }
  }, [["128/78", "mmHg"], ["64", "bpm"], ["68.4", "kg"]].map(([v, u]) => /*#__PURE__*/React.createElement("div", {
    key: u
  }, /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "19px",
      fontWeight: 500,
      color: "var(--text-strong)"
    }
  }, v), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)"
    }
  }, u)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: 4,
      height: 54,
      marginTop: 14
    }
  }, [54, 61, 48, 66, 58, 70, 62, 57, 64, 60, 68, 55, 63, 59].map((h, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      flex: 1,
      height: `${h}%`,
      background: i === 13 ? "var(--data-1)" : "var(--teal-200)",
      borderRadius: "var(--radius-xs)"
    }
  }))))), /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Recent contacts"
  }, [["14 May", "Video consultation", "Scheduled, 09:20"], ["3 May", "Result reviewed", "Full blood count"], ["28 April", "Cardiology letter", "Dr Ilse Vermeer"], ["21 April", "Prescription renewed", "Ramipril 5mg"]].map(([d, t, m]) => /*#__PURE__*/React.createElement("div", {
    key: d + t,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "12px 18px",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "12.5px",
      color: "var(--text-muted)",
      width: 66,
      flex: "none"
    }
  }, d), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "14px",
      fontWeight: 600,
      color: "var(--text-strong)",
      flex: 1
    }
  }, t), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "13px",
      color: "var(--text-muted)"
    }
  }, m), /*#__PURE__*/React.createElement(Icon, {
    name: "caret-right",
    size: 15,
    color: "var(--text-faint)"
  }))))) : null, tab === "results" ? /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Full blood count",
    subtitle: "Collected 2 May, reported 3 May by Kalvebod Laboratory",
    action: /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "s",
      iconLeft: "download-simple"
    }, "PDF"), /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "check"
    }, "Sign off"))
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: "100%",
      borderCollapse: "collapse"
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ["Marker", "Value", "Reference", "State"].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: h === "Marker" ? "left" : h === "State" ? "right" : "left",
      padding: "10px 18px",
      fontSize: "12px",
      fontWeight: 600,
      letterSpacing: "0.02em",
      textTransform: "uppercase",
      color: "var(--text-faint)",
      borderTop: "1px solid var(--border-subtle)",
      borderBottom: "1px solid var(--border-subtle)",
      background: "var(--surface-sunken)"
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, patientResults.map(([n, v, u, r, tone, state]) => /*#__PURE__*/React.createElement("tr", {
    key: n
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "12px 18px",
      fontSize: "14px",
      fontWeight: 600,
      color: "var(--text-strong)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, n), /*#__PURE__*/React.createElement("td", {
    className: "tabular",
    style: {
      padding: "12px 18px",
      fontFamily: "var(--font-mono)",
      fontSize: "13.5px",
      color: tone === "urgent" ? "var(--text-danger)" : "var(--text-strong)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, v, " ", u), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "12px 18px",
      fontSize: "13px",
      color: "var(--text-muted)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, r), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "12px 18px",
      textAlign: "right",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: tone,
    size: "s"
  }, state))))))) : null, tab === "meds" ? /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Current medications",
    action: /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "plus"
    }, "Prescribe")
  }, [["Ramipril 5mg", "One tablet each morning", "Renewed 21 April, 6 months"], ["Colecalciferol 20 micrograms", "One capsule daily", "Started 3 May, 3 months"], ["Salbutamol 100 micrograms", "As needed, up to four times daily", "Renewed 2 March, 12 months"]].map(([n, d, m]) => /*#__PURE__*/React.createElement("div", {
    key: n,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 14,
      padding: "14px 18px",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 34,
      height: 34,
      borderRadius: "var(--radius-pill)",
      background: "var(--surface-brand-subtle)",
      color: "var(--text-brand)",
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "pill",
    size: 17
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "var(--text-body)"
    }
  }, d)), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, m), /*#__PURE__*/React.createElement(IconButton, {
    icon: "dots-three-vertical",
    label: "Medication actions",
    size: "s"
  })))) : null, tab === "notes" ? /*#__PURE__*/React.createElement(Card, {
    title: "Consultation note",
    subtitle: "14 May, draft"
  }, /*#__PURE__*/React.createElement(Input, {
    multiline: true,
    rows: 8,
    value: note,
    onChange: e => setNote(e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement(Checkbox, {
    checked: true,
    label: "Share this note with the patient",
    description: "Visible in their record as soon as you sign it."
  }), /*#__PURE__*/React.createElement(Checkbox, {
    label: "Copy to Dr Ilse Vermeer, Cardiology"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement(Button, {
    size: "s",
    iconLeft: "check"
  }, "Sign and file"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "s"
  }, "Save draft"))) : null), /*#__PURE__*/React.createElement("aside", {
    style: {
      borderLeft: "1px solid var(--border-subtle)",
      background: "var(--surface-card)",
      overflowY: "auto",
      padding: "22px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 18
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(ConsoleAvatar, {
    seed: patient.seed,
    size: 52,
    name: patient.patient
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-title-s-size)",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, patient.patient), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "var(--text-muted)"
    }
  }, "47 years, she/her"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, [["phone", "+45 31 47 62 18"], ["envelope-simple", "marit.solheim@kalvebod.example"], ["map-pin", "Islands Brygge 42, Copenhagen"], ["shield-check", "Nord Forsikring, 44-2018"]].map(([icon, v]) => /*#__PURE__*/React.createElement("div", {
    key: v,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 9,
      fontSize: "13px",
      color: "var(--text-body)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 16,
    color: "var(--text-faint)"
  }), v))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "12px 14px",
      background: "var(--surface-danger-subtle)",
      border: "1px solid var(--red-100)",
      borderRadius: "var(--radius-card)"
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 7,
      fontSize: "13.5px",
      fontWeight: 600,
      color: "var(--text-danger)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "warning",
    size: 16
  }), "Penicillin allergy"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-body)",
      marginTop: 3
    }
  }, "Urticaria, recorded 2016 by Dr Krogh.")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "var(--text-faint)",
      marginBottom: 8
    }
  }, "Reason for today"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14px",
      color: "var(--text-body)",
      lineHeight: 1.55
    }
  }, patient.reason)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "var(--text-faint)",
      marginBottom: 8
    }
  }, "Care team"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, [["halden-krogh", "Dr Tobias Krogh", "General practice"], ["halden-vermeer", "Dr Ilse Vermeer", "Cardiology"]].map(([s, n, r]) => /*#__PURE__*/React.createElement("div", {
    key: n,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(ConsoleAvatar, {
    seed: s,
    size: 30,
    name: n
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)"
    }
  }, r)))))))));
}
window.PatientScreen = PatientScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/PatientScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/ResultsScreen.jsx
try { (() => {
const {
  Toast,
  Card,
  Badge,
  Button,
  Tabs,
  Input,
  Icon,
  IconButton
} = window.HaldenHealthDesignSystem_a48a34;
const resultsQueue = [{
  patient: "Marit Solheim",
  seed: "halden-marit",
  test: "Vitamin D",
  value: "38 nmol/L",
  flag: "urgent",
  state: "Low",
  when: "3 May"
}, {
  patient: "Aksel Bråten",
  seed: "halden-aksel",
  test: "LDL cholesterol",
  value: "3.1 mmol/L",
  flag: "pending",
  state: "Borderline",
  when: "3 May"
}, {
  patient: "Henrik Lindqvist",
  seed: "halden-henrik",
  test: "Chest x-ray",
  value: "Report attached",
  flag: "pending",
  state: "Review",
  when: "2 May"
}, {
  patient: "Yusuf Demir",
  seed: "halden-yusuf",
  test: "HbA1c",
  value: "44 mmol/mol",
  flag: "pending",
  state: "Raised",
  when: "2 May"
}, {
  patient: "Ingrid Halvorsen",
  seed: "halden-ingrid",
  test: "Full blood count",
  value: "14 markers normal",
  flag: "confirmed",
  state: "Normal",
  when: "1 May"
}];
function ResultsScreen({
  onOpenPatient
}) {
  const [filter, setFilter] = React.useState("review");
  const rows = filter === "review" ? resultsQueue.filter(r => r.flag !== "confirmed") : resultsQueue;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TopBar, {
    title: "Results",
    subtitle: "4 results waiting for sign-off",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Input, {
      size: "s",
      iconLeft: "magnifying-glass",
      placeholder: "Search results",
      style: {
        width: 220
      }
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "s",
      iconLeft: "check"
    }, "Sign off all normal")),
    tabs: /*#__PURE__*/React.createElement(Tabs, {
      value: filter,
      onChange: setFilter,
      items: [{
        value: "review",
        label: "Needs review",
        count: 4
      }, {
        value: "all",
        label: "All results"
      }]
    })
  }), /*#__PURE__*/React.createElement(Panel, null, /*#__PURE__*/React.createElement(Toast, {
    inline: true,
    tone: "warning",
    title: "One result is outside the reference range",
    message: "Vitamin D for Marit Solheim, 38 nmol/L on 2 May. Not yet shared with the patient."
  }), /*#__PURE__*/React.createElement(Card, {
    padding: "none"
  }, rows.map((r, i) => /*#__PURE__*/React.createElement("div", {
    key: r.test + r.patient,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "14px 18px",
      borderTop: i ? "1px solid var(--border-subtle)" : "none"
    }
  }, /*#__PURE__*/React.createElement(ConsoleAvatar, {
    seed: r.seed,
    name: r.patient
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      width: 190,
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, r.patient), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, r.when)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14px",
      color: "var(--text-body)"
    }
  }, r.test), /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "12.5px",
      color: r.flag === "urgent" ? "var(--text-danger)" : "var(--text-muted)"
    }
  }, r.value)), /*#__PURE__*/React.createElement(Badge, {
    tone: r.flag,
    size: "s"
  }, r.state), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "s",
    onClick: () => onOpenPatient({
      patient: r.patient,
      seed: r.seed,
      reason: `${r.test} review`
    })
  }, "Open"), /*#__PURE__*/React.createElement(IconButton, {
    icon: "check",
    label: "Sign off",
    size: "s",
    tone: "brand"
  }))))));
}
window.ResultsScreen = ResultsScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/ResultsScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/ScheduleScreen.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Tabs,
  Icon,
  IconButton,
  Input,
  Toast,
  Tooltip
} = window.HaldenHealthDesignSystem_a48a34;
const scheduleDay = [{
  time: "08:40",
  dur: "20 min",
  patient: "Aksel Bråten",
  seed: "halden-aksel",
  reason: "Blood pressure review",
  channel: "video",
  state: ["neutral", "Completed"]
}, {
  time: "09:00",
  dur: "15 min",
  patient: "Nadia Farsani",
  seed: "halden-nadia",
  reason: "Eczema follow-up",
  channel: "phone",
  state: ["neutral", "Completed"]
}, {
  time: "09:20",
  dur: "20 min",
  patient: "Marit Solheim",
  seed: "halden-marit",
  reason: "Vitamin D result, ramipril review",
  channel: "video",
  state: ["live", "In waiting room"],
  now: true
}, {
  time: "09:45",
  dur: "20 min",
  patient: "Henrik Lindqvist",
  seed: "halden-henrik",
  reason: "Persistent cough, three weeks",
  channel: "video",
  state: ["confirmed", "Confirmed"]
}, {
  time: "10:10",
  dur: "30 min",
  patient: "Yusuf Demir",
  seed: "halden-yusuf",
  reason: "New patient, diabetes handover",
  channel: "clinic",
  state: ["confirmed", "Confirmed"]
}, {
  time: "10:45",
  dur: "15 min",
  patient: "Ingrid Halvorsen",
  seed: "halden-ingrid",
  reason: "Repeat prescription",
  channel: "phone",
  state: ["pending", "Awaiting confirmation"]
}, {
  time: "11:15",
  dur: "20 min",
  patient: "Otto Rasmussen",
  seed: "halden-otto",
  reason: "Knee pain after fall",
  channel: "clinic",
  state: ["confirmed", "Confirmed"]
}];
const channelIcon = {
  video: "video-camera",
  phone: "phone",
  clinic: "buildings"
};
function ScheduleScreen({
  onOpenPatient,
  onStartConsult
}) {
  const [range, setRange] = React.useState("day");
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(TopBar, {
    title: "Thursday 14 May",
    subtitle: "11 appointments, 2 completed, 1 patient waiting",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Input, {
      size: "s",
      iconLeft: "magnifying-glass",
      placeholder: "Search patients",
      style: {
        width: 220
      }
    }), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "s",
      iconLeft: "calendar-plus"
    }, "Add slot"), /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "video-camera",
      onClick: onStartConsult
    }, "Start next consultation")),
    tabs: /*#__PURE__*/React.createElement(Tabs, {
      variant: "segmented",
      size: "s",
      value: range,
      onChange: setRange,
      items: [{
        value: "day",
        label: "Day"
      }, {
        value: "week",
        label: "Week"
      }, {
        value: "month",
        label: "Month"
      }],
      style: {
        display: "inline-flex",
        marginBottom: 14
      }
    })
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "grid",
      gridTemplateColumns: "minmax(0,1fr) 320px",
      gap: 0,
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement(Panel, null, /*#__PURE__*/React.createElement(Toast, {
    inline: true,
    tone: "info",
    title: "Marit Solheim is in the waiting room",
    message: "Joined at 09:12 for the 09:20 video consultation.",
    action: /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "video-camera",
      onClick: onStartConsult
    }, "Admit and start")
  }), /*#__PURE__*/React.createElement(Card, {
    padding: "none"
  }, scheduleDay.map((a, i) => /*#__PURE__*/React.createElement("div", {
    key: a.time,
    onClick: () => onOpenPatient(a),
    style: {
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "14px 18px",
      cursor: "pointer",
      borderTop: i ? "1px solid var(--border-subtle)" : "none",
      background: a.now ? "var(--surface-brand-subtle)" : "transparent"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 62,
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "14px",
      fontWeight: 500,
      color: "var(--text-strong)"
    }
  }, a.time), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "11.5px",
      color: "var(--text-muted)"
    }
  }, a.dur)), /*#__PURE__*/React.createElement(ConsoleAvatar, {
    seed: a.seed,
    name: a.patient
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "15px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, a.patient), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "var(--text-muted)",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap"
    }
  }, a.reason)), /*#__PURE__*/React.createElement(Tooltip, {
    label: a.channel === "video" ? "Video consultation" : a.channel === "phone" ? "Phone call" : "In person, Kalvebod Clinic"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      color: "var(--text-muted)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: channelIcon[a.channel],
    size: 18
  }))), /*#__PURE__*/React.createElement(Badge, {
    tone: a.state[0],
    size: "s",
    dot: a.state[0] === "live"
  }, a.state[1]), /*#__PURE__*/React.createElement(IconButton, {
    icon: "dots-three-vertical",
    label: "Appointment actions",
    size: "s"
  }))))), /*#__PURE__*/React.createElement("aside", {
    style: {
      borderLeft: "1px solid var(--border-subtle)",
      background: "var(--surface-card)",
      overflowY: "auto",
      padding: "22px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "var(--text-faint)"
    }
  }, "Needs review"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8,
      marginTop: 10
    }
  }, [["Vitamin D, low", "Marit Solheim", "urgent"], ["LDL 3.1, borderline", "Aksel Bråten", "pending"], ["Chest x-ray report", "Henrik Lindqvist", "pending"], ["HbA1c 44", "Yusuf Demir", "pending"]].map(([t, p, tone]) => /*#__PURE__*/React.createElement("div", {
    key: t,
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 10,
      padding: "10px 12px",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-card)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, t), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, p)), /*#__PURE__*/React.createElement(Badge, {
    tone: tone,
    size: "s"
  }, tone === "urgent" ? "Urgent" : "Review"))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "var(--text-faint)"
    }
  }, "Today at a glance"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
      marginTop: 10
    }
  }, [["11", "appointments"], ["4", "results to sign"], ["2", "messages"], ["18", "min average"]].map(([n, l]) => /*#__PURE__*/React.createElement("div", {
    key: l,
    style: {
      padding: "12px",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-card)"
    }
  }, /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "20px",
      fontWeight: 500,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)"
    }
  }, l))))))));
}
window.ScheduleScreen = ScheduleScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/ScheduleScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/clinician-console/app.jsx
try { (() => {
function ClinicianConsole() {
  const [view, setView] = React.useState("schedule");
  const [patient, setPatient] = React.useState({
    patient: "Marit Solheim",
    seed: "halden-marit",
    reason: "Vitamin D result and ramipril review"
  });
  const openPatient = p => {
    setPatient(p);
    setView("patient");
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      width: 1440,
      height: 900,
      background: "var(--surface-page)",
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-xl)",
      overflow: "hidden",
      boxShadow: "var(--shadow-4)"
    }
  }, /*#__PURE__*/React.createElement(Sidebar, {
    view: view === "patient" || view === "consult" ? "schedule" : view,
    onView: setView
  }), /*#__PURE__*/React.createElement("main", {
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      minWidth: 0
    }
  }, view === "schedule" ? /*#__PURE__*/React.createElement(ScheduleScreen, {
    onOpenPatient: openPatient,
    onStartConsult: () => setView("consult")
  }) : null, view === "patient" ? /*#__PURE__*/React.createElement(PatientScreen, {
    patient: patient,
    onBack: () => setView("schedule"),
    onStartConsult: () => setView("consult")
  }) : null, view === "consult" ? /*#__PURE__*/React.createElement(ConsultationScreen, {
    onEnd: () => setView("patient")
  }) : null, view === "results" ? /*#__PURE__*/React.createElement(ResultsScreen, {
    onOpenPatient: openPatient
  }) : null, view === "patients" || view === "messages" || view === "letters" ? /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      color: "var(--text-muted)"
    }
  }, /*#__PURE__*/React.createElement(DS.Icon, {
    name: "squares-four",
    size: 26,
    color: "var(--text-faint)"
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "15px"
    }
  }, "Not part of this kit yet."), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      maxWidth: "40ch",
      textAlign: "center"
    }
  }, "No source design was provided for patients, messages or letters, so the screen is intentionally blank rather than invented.")) : null));
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(ClinicianConsole, null));
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/clinician-console/app.jsx", error: String((e && e.message) || e) }); }

// ui_kits/marketing-site/Chrome.jsx
try { (() => {
const M = window.HaldenHealthDesignSystem_a48a34;
const siteNav = ["For patients", "For clinics", "Security", "Pricing", "Support"];
function SiteNav() {
  const [hover, setHover] = React.useState(null);
  return /*#__PURE__*/React.createElement("header", {
    style: {
      position: "sticky",
      top: 0,
      zIndex: 40,
      height: 72,
      display: "flex",
      alignItems: "center",
      background: "var(--surface-glass)",
      backdropFilter: "var(--blur-glass)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "flex",
      alignItems: "center",
      gap: 32
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "18px",
      fontWeight: 600,
      letterSpacing: "-0.018em",
      color: "var(--teal-700)"
    }
  }, "Halden ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--teal-500)"
    }
  }, "Health")), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 26,
      flex: 1
    }
  }, siteNav.map(n => /*#__PURE__*/React.createElement("a", {
    key: n,
    href: "#",
    onClick: e => e.preventDefault(),
    onMouseEnter: () => setHover(n),
    onMouseLeave: () => setHover(null),
    style: {
      fontSize: "14.5px",
      fontWeight: 500,
      color: hover === n ? "var(--text-strong)" : "var(--text-body)",
      borderBottom: "none",
      whiteSpace: "nowrap"
    }
  }, n))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(M.Button, {
    variant: "ghost",
    size: "s"
  }, "Sign in"), /*#__PURE__*/React.createElement(M.Button, {
    size: "s"
  }, "Book a visit"))));
}
function SiteFooter() {
  const cols = [["Patients", ["Book a visit", "Video consultations", "Your record", "Prescriptions"]], ["Clinics", ["Clinician console", "Scheduling", "Integrations", "Onboarding"]], ["Company", ["About", "Security", "Careers", "Press"]], ["Legal", ["Privacy notice", "Terms", "Data processing", "Accessibility"]]];
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      background: "var(--teal-900)",
      color: "rgb(255 255 255 / .74)",
      padding: "56px 0 32px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "grid",
      gridTemplateColumns: "1.4fr repeat(4,1fr)",
      gap: 32
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "18px",
      fontWeight: 600,
      letterSpacing: "-0.018em",
      color: "#fff"
    }
  }, "Halden ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--teal-300)"
    }
  }, "Health")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      lineHeight: 1.6,
      marginTop: 10,
      maxWidth: "30ch"
    }
  }, "Remote care for 240 clinics across Denmark, Norway and Sweden.")), cols.map(([h, links]) => /*#__PURE__*/React.createElement("div", {
    key: h
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      fontWeight: 600,
      color: "#fff",
      marginBottom: 10
    }
  }, h), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 7
    }
  }, links.map(l => /*#__PURE__*/React.createElement("a", {
    key: l,
    href: "#",
    onClick: e => e.preventDefault(),
    style: {
      fontSize: "13.5px",
      color: "rgb(255 255 255 / .68)",
      borderBottom: "none"
    }
  }, l)))))), /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "36px auto 0",
      padding: "18px 32px 0",
      borderTop: "1px solid var(--border-inverse)",
      display: "flex",
      justifyContent: "space-between",
      fontSize: "12.5px",
      color: "rgb(255 255 255 / .55)"
    }
  }, /*#__PURE__*/React.createElement("span", null, "Halden Health ApS, Islands Brygge 42, Copenhagen"), /*#__PURE__*/React.createElement("span", null, "ISO 27001 certified. GDPR compliant.")));
}
Object.assign(window, {
  M,
  SiteNav,
  SiteFooter
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/marketing-site/Chrome.jsx", error: String((e && e.message) || e) }); }

// ui_kits/marketing-site/Hero.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Icon
} = window.HaldenHealthDesignSystem_a48a34;
function Hero() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      background: "linear-gradient(180deg,var(--teal-50),var(--surface-page) 70%)",
      paddingTop: 72,
      paddingBottom: 80
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "grid",
      gridTemplateColumns: "1.05fr 0.95fr",
      gap: 56,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: "var(--font-display)",
      fontSize: "clamp(38px,4vw,var(--text-display-l-size))",
      lineHeight: "var(--text-display-l-lh)",
      letterSpacing: "var(--text-display-l-track)",
      fontWeight: 700,
      color: "var(--teal-900)",
      maxWidth: "18ch"
    }
  }, "See a clinician without rearranging your day"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-l-size)",
      lineHeight: 1.6,
      color: "var(--text-body)",
      maxWidth: "46ch",
      marginTop: 18
    }
  }, "Book, video call and read your records in one place. The same clinicians, online or in clinic."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      marginTop: 26
    }
  }, /*#__PURE__*/React.createElement(Button, {
    size: "l",
    iconLeft: "calendar-plus"
  }, "Book a visit"), /*#__PURE__*/React.createElement(Button, {
    size: "l",
    variant: "secondary",
    iconRight: "arrow-right"
  }, "See how it works"))), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      borderRadius: "var(--radius-xl)",
      overflow: "hidden",
      boxShadow: "var(--shadow-3)"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-hero-consult/1000/760",
    alt: "A patient speaking with a clinician on a video call at home",
    style: {
      width: "100%",
      height: 420,
      objectFit: "cover",
      filter: "saturate(.94)",
      display: "block"
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: -28,
      bottom: -30,
      width: 320
    }
  }, /*#__PURE__*/React.createElement(Card, {
    tone: "brand",
    padding: "default",
    title: "Tuesday 14 May, 09:20",
    subtitle: "Dr Ilse Vermeer, Cardiology",
    action: /*#__PURE__*/React.createElement(Badge, {
      tone: "live",
      dot: true
    }, "Starting soon"),
    footer: /*#__PURE__*/React.createElement(Button, {
      size: "s",
      iconLeft: "video-camera"
    }, "Join consultation")
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-body)"
    }
  }, "Video consultation, 20 minutes."))))), /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "56px auto 0",
      padding: "0 32px",
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      gap: 24,
      borderTop: "1px solid var(--border-subtle)",
      paddingTop: 26
    }
  }, [["240", "clinics on Halden"], ["11 min", "median wait for a video slot"], ["94.6%", "of consultations start on time"], ["ISO 27001", "certified since 2021"]].map(([n, l]) => /*#__PURE__*/React.createElement("div", {
    key: l
  }, /*#__PURE__*/React.createElement("p", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "24px",
      fontWeight: 500,
      color: "var(--teal-700)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-muted)",
      marginTop: 4,
      maxWidth: "26ch"
    }
  }, l)))));
}
window.Hero = Hero;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/marketing-site/Hero.jsx", error: String((e && e.message) || e) }); }

// ui_kits/marketing-site/Sections.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Icon,
  Tag
} = window.HaldenHealthDesignSystem_a48a34;
function HowItWorks() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      padding: "72px 0",
      background: "var(--surface-page)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px"
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: "var(--font-display)",
      fontSize: "var(--text-display-m-size)",
      lineHeight: "var(--text-display-m-lh)",
      letterSpacing: "var(--text-display-m-track)",
      fontWeight: 600,
      color: "var(--teal-900)",
      maxWidth: "24ch"
    }
  }, "Three things, no paperwork"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1.2fr 1fr 1fr",
      gap: 20,
      marginTop: 32
    }
  }, /*#__PURE__*/React.createElement("article", {
    style: {
      borderRadius: "var(--radius-card)",
      overflow: "hidden",
      border: "1px solid var(--border-subtle)",
      background: "var(--surface-card)",
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-book-slot/900/500",
    alt: "Patient choosing an appointment time on a phone",
    style: {
      width: "100%",
      height: 190,
      objectFit: "cover",
      filter: "saturate(.94)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "20px 22px 24px"
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: "var(--text-title-m-size)",
      fontWeight: 600,
      color: "var(--text-strong)",
      letterSpacing: "var(--text-title-m-track)"
    }
  }, "Book"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      lineHeight: 1.6,
      color: "var(--text-body)",
      marginTop: 8
    }
  }, "Pick video, phone or in person. Real availability from your own clinic, including evenings."))), /*#__PURE__*/React.createElement("article", {
    style: {
      borderRadius: "var(--radius-card)",
      background: "var(--teal-700)",
      color: "#fff",
      padding: "24px 22px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "video-camera",
    size: 26,
    color: "var(--teal-200)"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: "var(--text-title-m-size)",
      fontWeight: 600,
      letterSpacing: "var(--text-title-m-track)"
    }
  }, "Meet"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      lineHeight: 1.6,
      color: "rgb(255 255 255 / .82)",
      marginTop: 8
    }
  }, "Join from the browser. Nothing to install, and the clinician sees your record while you talk."))), /*#__PURE__*/React.createElement("article", {
    style: {
      borderRadius: "var(--radius-card)",
      border: "1px solid var(--border-subtle)",
      background: "var(--surface-card)",
      padding: "24px 22px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      gap: 18
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: "var(--text-title-m-size)",
      fontWeight: 600,
      color: "var(--text-strong)",
      letterSpacing: "var(--text-title-m-track)"
    }
  }, "Follow up"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      lineHeight: 1.6,
      color: "var(--text-body)",
      marginTop: 8
    }
  }, "Notes, results and prescriptions land in your record, usually the same day.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    icon: "test-tube"
  }, "Results"), /*#__PURE__*/React.createElement(Tag, {
    icon: "pill"
  }, "Prescriptions"), /*#__PURE__*/React.createElement(Tag, {
    icon: "file-text"
  }, "Letters"))))));
}
function ForClinics() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      padding: "72px 0",
      background: "var(--surface-card)",
      borderTop: "1px solid var(--border-subtle)",
      borderBottom: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "grid",
      gridTemplateColumns: "1fr 1.15fr",
      gap: 56,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-eyebrow-size)",
      letterSpacing: "var(--text-eyebrow-track)",
      textTransform: "uppercase",
      fontWeight: 600,
      color: "var(--text-faint)"
    }
  }, "For clinics"), /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: "var(--font-display)",
      fontSize: "var(--text-display-m-size)",
      lineHeight: "var(--text-display-m-lh)",
      letterSpacing: "var(--text-display-m-track)",
      fontWeight: 600,
      color: "var(--teal-900)",
      marginTop: 10,
      maxWidth: "20ch"
    }
  }, "One console for the whole clinic day"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-l-size)",
      lineHeight: 1.6,
      color: "var(--text-body)",
      maxWidth: "48ch",
      marginTop: 14
    }
  }, "Schedule, waiting room, record and notes in a single window. Clinicians sign off results without switching systems."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      marginTop: 24
    }
  }, ["Waiting room shows who has arrived and who is late", "Notes, prescriptions and referrals from inside the call", "Results queue with reference ranges and one-tap sign-off"].map(t => /*#__PURE__*/React.createElement("div", {
    key: t,
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check-circle",
    size: 19,
    color: "var(--teal-500)",
    style: {
      marginTop: 1
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "14.5px",
      color: "var(--text-body)"
    }
  }, t)))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 26
    }
  }, /*#__PURE__*/React.createElement(Button, {
    size: "l",
    variant: "secondary",
    iconRight: "arrow-right"
  }, "Talk to our clinic team"))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderRadius: "var(--radius-xl)",
      overflow: "hidden",
      border: "1px solid var(--border-default)",
      boxShadow: "var(--shadow-3)"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-clinic-console/1200/820",
    alt: "Clinician working at a desk with two screens",
    style: {
      width: "100%",
      height: 440,
      objectFit: "cover",
      filter: "saturate(.92)",
      display: "block"
    }
  }))));
}
function SecurityBand() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      background: "var(--teal-900)",
      color: "#fff",
      padding: "72px 0"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 64,
      alignItems: "start"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: "var(--font-display)",
      fontSize: "var(--text-display-m-size)",
      lineHeight: "var(--text-display-m-lh)",
      letterSpacing: "var(--text-display-m-track)",
      fontWeight: 600,
      maxWidth: "22ch"
    }
  }, "Your record stays yours"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-body-l-size)",
      lineHeight: 1.6,
      color: "rgb(255 255 255 / .78)",
      maxWidth: "46ch",
      marginTop: 14
    }
  }, "Consultations are encrypted end to end. You choose which clinician sees what, and every access is logged."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 18,
      marginTop: 28
    }
  }, [["lock-simple", "End to end encryption", "Video, chat and files"], ["shield-check", "ISO 27001", "Audited annually"], ["eye-slash", "No advertising", "Records are never sold"], ["clock-counter-clockwise", "Access log", "Every view, every export"]].map(([icon, t, m]) => /*#__PURE__*/React.createElement("div", {
    key: t,
    style: {
      display: "flex",
      gap: 11
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 20,
    color: "var(--teal-300)",
    style: {
      marginTop: 2
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600
    }
  }, t), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "rgb(255 255 255 / .66)"
    }
  }, m)))))), /*#__PURE__*/React.createElement("figure", {
    style: {
      margin: 0,
      padding: "28px 30px",
      background: "rgb(255 255 255 / .07)",
      border: "1px solid var(--border-inverse)",
      borderRadius: "var(--radius-xl)"
    }
  }, /*#__PURE__*/React.createElement("blockquote", {
    style: {
      margin: 0,
      fontSize: "20px",
      lineHeight: 1.5,
      letterSpacing: "-0.01em",
      color: "#fff"
    }
  }, "\"I saw my cardiologist from the kitchen table, and the note was in my record before lunch.\""), /*#__PURE__*/React.createElement("figcaption", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      marginTop: 22
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-quote-patient/120/120",
    alt: "",
    style: {
      width: 40,
      height: 40,
      borderRadius: "var(--radius-pill)",
      objectFit: "cover"
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14px",
      fontWeight: 600,
      color: "#fff"
    }
  }, "Marit Solheim"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "rgb(255 255 255 / .66)"
    }
  }, "Patient, Kalvebod Clinic"))))));
}
function ClosingCta() {
  return /*#__PURE__*/React.createElement("section", {
    style: {
      padding: "64px 0",
      background: "var(--teal-50)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1240,
      margin: "0 auto",
      padding: "0 32px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 32,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontFamily: "var(--font-display)",
      fontSize: "28px",
      lineHeight: 1.2,
      letterSpacing: "-0.016em",
      fontWeight: 600,
      color: "var(--teal-900)"
    }
  }, "Ready when you are"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "15.5px",
      color: "var(--text-body)",
      marginTop: 6
    }
  }, "Most patients get a video slot within a day.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Button, {
    size: "l",
    iconLeft: "calendar-plus"
  }, "Book a visit"), /*#__PURE__*/React.createElement(Button, {
    size: "l",
    variant: "secondary"
  }, "Find your clinic"))));
}
Object.assign(window, {
  HowItWorks,
  ForClinics,
  SecurityBand,
  ClosingCta
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/marketing-site/Sections.jsx", error: String((e && e.message) || e) }); }

// ui_kits/marketing-site/site.jsx
try { (() => {
function MarketingSite() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 1440,
      background: "var(--surface-page)",
      border: "1px solid var(--border-default)",
      borderRadius: "var(--radius-xl)",
      overflow: "hidden",
      boxShadow: "var(--shadow-4)"
    }
  }, /*#__PURE__*/React.createElement(SiteNav, null), /*#__PURE__*/React.createElement(Hero, null), /*#__PURE__*/React.createElement(HowItWorks, null), /*#__PURE__*/React.createElement(ForClinics, null), /*#__PURE__*/React.createElement(SecurityBand, null), /*#__PURE__*/React.createElement(ClosingCta, null), /*#__PURE__*/React.createElement(SiteFooter, null));
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(MarketingSite, null));
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/marketing-site/site.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/AccountScreen.jsx
try { (() => {
const {
  Toast,
  Card,
  Button,
  Switch,
  Icon,
  IconButton,
  Tag
} = window.HaldenHealthDesignSystem_a48a34;
function AccountScreen() {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(AppHeader, {
    title: "Account",
    subtitle: "Marit Solheim",
    right: /*#__PURE__*/React.createElement(Avatar, {
      seed: "halden-marit",
      name: "Marit Solheim"
    })
  }), /*#__PURE__*/React.createElement(ScrollArea, null, /*#__PURE__*/React.createElement(Card, {
    padding: "none"
  }, [["identification-card", "Personal details", "Born 12 March 1979"], ["credit-card", "Payments and insurance", "Nord Forsikring, policy 44-2018"], ["map-pin", "Registered clinic", "Kalvebod Clinic, Copenhagen"]].map(([icon, t, m], i) => /*#__PURE__*/React.createElement("div", {
    key: t,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "14px 16px",
      borderTop: i ? "1px solid var(--border-subtle)" : "none"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 19,
    color: "var(--text-brand)"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, t), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, m)), /*#__PURE__*/React.createElement(Icon, {
    name: "caret-right",
    size: 16,
    color: "var(--text-faint)"
  })))), /*#__PURE__*/React.createElement(Card, {
    title: "Notifications"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Switch, {
    checked: true,
    label: "Appointment reminders by SMS",
    description: "24 hours and 1 hour before your visit."
  }), /*#__PURE__*/React.createElement(Switch, {
    checked: true,
    label: "New results",
    description: "As soon as a clinician has reviewed them."
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Health tips and campaigns"
  }))), /*#__PURE__*/React.createElement(Toast, {
    inline: true,
    tone: "info",
    title: "Two-step sign-in is on",
    message: "You confirm each sign-in with the code sent to your phone."
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    iconLeft: "sign-out",
    fullWidth: true
  }, "Sign out")));
}
window.AccountScreen = AccountScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/AccountScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/BookingScreen.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Radio,
  Select,
  Input,
  Icon,
  Tag
} = window.HaldenHealthDesignSystem_a48a34;
const bookingDays = [{
  key: "mon",
  d: "Mon",
  n: "13",
  slots: 2
}, {
  key: "tue",
  d: "Tue",
  n: "14",
  slots: 5
}, {
  key: "wed",
  d: "Wed",
  n: "15",
  slots: 0
}, {
  key: "thu",
  d: "Thu",
  n: "16",
  slots: 4
}, {
  key: "fri",
  d: "Fri",
  n: "17",
  slots: 1
}];
const bookingTimes = ["08:40", "09:20", "10:00", "11:20", "13:40", "16:00"];
function BookingScreen({
  onConfirm
}) {
  const [channel, setChannel] = React.useState("video");
  const [spec, setSpec] = React.useState("gp");
  const [day, setDay] = React.useState("tue");
  const [time, setTime] = React.useState("09:20");
  const [reason, setReason] = React.useState("");
  const dayLabel = bookingDays.find(d => d.key === day);
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(AppHeader, {
    title: "Book a visit",
    subtitle: "Step 1 of 2"
  }), /*#__PURE__*/React.createElement(ScrollArea, null, /*#__PURE__*/React.createElement(Radio, {
    name: "channel",
    label: "How would you like to be seen?",
    value: channel,
    onChange: setChannel,
    options: [{
      value: "video",
      label: "Video consultation",
      description: "12 to 20 minutes, from home."
    }, {
      value: "phone",
      label: "Phone call",
      description: "Best for follow-ups and results."
    }, {
      value: "clinic",
      label: "In person",
      description: "Kalvebod Clinic, next slot Thursday."
    }]
  }), /*#__PURE__*/React.createElement(Select, {
    label: "Speciality",
    value: spec,
    onChange: e => setSpec(e.target.value),
    hint: "No referral needed for general practice.",
    options: [{
      value: "gp",
      label: "General practice"
    }, {
      value: "cardio",
      label: "Cardiology"
    }, {
      value: "derm",
      label: "Dermatology"
    }, {
      value: "physio",
      label: "Physiotherapy"
    }]
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      fontWeight: 600,
      color: "var(--text-strong)",
      marginBottom: 8
    }
  }, "May 2026"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(5,1fr)",
      gap: 8
    }
  }, bookingDays.map(d => {
    const on = day === d.key,
      off = d.slots === 0;
    return /*#__PURE__*/React.createElement("button", {
      key: d.key,
      type: "button",
      disabled: off,
      onClick: () => setDay(d.key),
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2,
        padding: "10px 0 8px",
        minHeight: 68,
        background: on ? "var(--action-primary)" : off ? "var(--surface-sunken)" : "var(--surface-card)",
        color: on ? "#fff" : off ? "var(--action-disabled-text)" : "var(--text-strong)",
        border: `1px solid ${on ? "var(--action-primary)" : "var(--border-default)"}`,
        borderRadius: "var(--radius-control)",
        cursor: off ? "not-allowed" : "pointer"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "11.5px",
        opacity: .8
      }
    }, d.d), /*#__PURE__*/React.createElement("span", {
      className: "tabular",
      style: {
        fontSize: "17px",
        fontWeight: 600
      }
    }, d.n), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "10.5px",
        opacity: .85
      }
    }, off ? "full" : `${d.slots} free`));
  }))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      fontWeight: 600,
      color: "var(--text-strong)",
      marginBottom: 8
    }
  }, "Available times"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(3,1fr)",
      gap: 8
    }
  }, bookingTimes.map(t => {
    const on = time === t;
    return /*#__PURE__*/React.createElement("button", {
      key: t,
      type: "button",
      onClick: () => setTime(t),
      className: "tabular",
      style: {
        minHeight: 44,
        fontFamily: "var(--font-mono)",
        fontSize: "14px",
        fontWeight: 500,
        background: on ? "var(--surface-brand-subtle)" : "var(--surface-card)",
        color: on ? "var(--text-brand)" : "var(--text-body)",
        border: `1px solid ${on ? "var(--border-brand)" : "var(--border-default)"}`,
        borderRadius: "var(--radius-control)",
        cursor: "pointer"
      }
    }, t);
  }))), /*#__PURE__*/React.createElement(Input, {
    label: "Reason for visit",
    multiline: true,
    rows: 3,
    value: reason,
    onChange: e => setReason(e.target.value),
    placeholder: "Persistent cough for two weeks",
    hint: "Shared with your clinician before the call."
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "12px 20px 16px",
      borderTop: "1px solid var(--border-subtle)",
      background: "var(--surface-card)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-muted)"
    }
  }, channel === "video" ? "Video" : channel === "phone" ? "Phone" : "In person", ", ", dayLabel.d, " ", dayLabel.n, " May"), /*#__PURE__*/React.createElement("span", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "14px",
      color: "var(--text-strong)"
    }
  }, time)), /*#__PURE__*/React.createElement(Button, {
    size: "l",
    fullWidth: true,
    iconLeft: "check",
    onClick: () => onConfirm({
      day: `${dayLabel.d} ${dayLabel.n} May`,
      time
    })
  }, "Confirm booking")));
}
window.BookingScreen = BookingScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/BookingScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/ConsultScreen.jsx
try { (() => {
const {
  Button,
  Badge,
  IconButton,
  Icon,
  Dialog,
  Toast
} = window.HaldenHealthDesignSystem_a48a34;
function ConsultScreen({
  onLeave
}) {
  const [joined, setJoined] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [camOff, setCamOff] = React.useState(false);
  const [confirmEnd, setConfirmEnd] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    if (!joined) return;
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, [joined]);
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      position: "relative",
      background: "var(--teal-900)",
      display: "flex",
      flexDirection: "column"
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-vermeer-call/800/1400",
    alt: "Dr Ilse Vermeer on video",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      filter: joined ? "saturate(.95)" : "saturate(.7) blur(6px)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      inset: 0,
      background: "var(--scrim-top)",
      height: 180
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 260,
      background: "var(--scrim-bottom)"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "16px 18px"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "arrow-left",
    label: "Leave",
    tone: "onMedia",
    onClick: onLeave
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, joined ? /*#__PURE__*/React.createElement(Badge, {
    tone: "live",
    dot: true
  }, mmss) : /*#__PURE__*/React.createElement(Badge, {
    tone: "pending"
  }, "Waiting room"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "0 9px",
      height: 24,
      borderRadius: "var(--radius-pill)",
      background: "rgb(255 255 255 / .16)",
      color: "#fff",
      fontSize: "12px",
      fontWeight: 600
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "lock-simple",
    size: 12
  }), "Encrypted"))), !joined ? /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      margin: "auto",
      padding: "0 24px",
      textAlign: "center",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-vermeer/160/160",
    alt: "Dr Ilse Vermeer",
    style: {
      width: 76,
      height: 76,
      borderRadius: "var(--radius-pill)",
      objectFit: "cover",
      border: "2px solid rgb(255 255 255 / .3)"
    }
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "var(--text-title-m-size)",
      fontWeight: 600,
      color: "#fff"
    }
  }, "Dr Ilse Vermeer"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14px",
      color: "rgb(255 255 255 / .78)"
    }
  }, "Cardiology, 09:20 consultation")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "rgb(255 255 255 / .72)",
      maxWidth: "34ch"
    }
  }, "Your clinician is finishing another consultation and is running about 6 minutes late."), /*#__PURE__*/React.createElement(Button, {
    size: "l",
    iconLeft: "video-camera",
    onClick: () => setJoined(true)
  }, "Join now")) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      right: 16,
      top: 68,
      width: 96,
      height: 128,
      borderRadius: "var(--radius-lg)",
      overflow: "hidden",
      border: "1px solid rgb(255 255 255 / .28)",
      background: "var(--teal-800)"
    }
  }, camOff ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      height: "100%",
      color: "rgb(255 255 255 / .6)"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "video-camera-slash",
    size: 22
  })) : /*#__PURE__*/React.createElement("img", {
    src: "https://picsum.photos/seed/halden-marit-selfview/200/280",
    alt: "Your camera",
    style: {
      width: "100%",
      height: "100%",
      objectFit: "cover"
    }
  })), joined ? /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 96
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "info",
    title: "Dr Vermeer shared your blood panel",
    message: "Full blood count, 2 May. It stays in your record after the call.",
    style: {
      maxWidth: "none"
    }
  })) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      marginTop: "auto",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      padding: "0 18px 28px"
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: muted ? "microphone-slash" : "microphone",
    label: muted ? "Unmute" : "Mute",
    size: "l",
    shape: "round",
    tone: "onMedia",
    onClick: () => setMuted(!muted)
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: camOff ? "video-camera-slash" : "video-camera",
    label: camOff ? "Turn camera on" : "Turn camera off",
    size: "l",
    shape: "round",
    tone: "onMedia",
    onClick: () => setCamOff(!camOff)
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "chat-circle-text",
    label: "Chat",
    size: "l",
    shape: "round",
    tone: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "phone-x",
    label: "End consultation",
    size: "l",
    shape: "round",
    tone: "onMedia",
    onClick: () => setConfirmEnd(true),
    style: {
      background: "var(--red-500)",
      color: "#fff"
    }
  })), /*#__PURE__*/React.createElement(Dialog, {
    open: confirmEnd,
    tone: "danger",
    width: 340,
    onClose: () => setConfirmEnd(false),
    title: "End the consultation?",
    description: "Dr Vermeer can still send notes and prescriptions afterwards.",
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "s",
      onClick: () => setConfirmEnd(false)
    }, "Stay"), /*#__PURE__*/React.createElement(Button, {
      variant: "danger",
      size: "s",
      onClick: onLeave
    }, "End consultation"))
  }));
}
window.ConsultScreen = ConsultScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/ConsultScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/HomeScreen.jsx
try { (() => {
const {
  Button,
  Card,
  Badge,
  Toast,
  Icon,
  IconButton,
  Tag
} = window.HaldenHealthDesignSystem_a48a34;
function HomeScreen({
  onJoin,
  onBook,
  onRecords
}) {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(AppHeader, {
    subtitle: "Good morning",
    title: "Marit",
    right: /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "center",
        gap: 6
      }
    }, /*#__PURE__*/React.createElement(IconButton, {
      icon: "bell",
      label: "Notifications"
    }), /*#__PURE__*/React.createElement(Avatar, {
      seed: "halden-marit",
      name: "Marit Solheim"
    }))
  }), /*#__PURE__*/React.createElement(ScrollArea, null, /*#__PURE__*/React.createElement(Card, {
    tone: "brand",
    padding: "loose",
    title: "Tuesday 14 May, 09:20",
    subtitle: "Dr Ilse Vermeer, Cardiology",
    action: /*#__PURE__*/React.createElement(Badge, {
      tone: "live",
      dot: true
    }, "Starting soon")
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      marginTop: 2
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    seed: "halden-vermeer",
    size: 44,
    name: "Dr Ilse Vermeer"
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-body)",
      flex: 1
    }
  }, "Video consultation, 20 minutes. You can join up to 10 minutes early.")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement(Button, {
    size: "m",
    iconLeft: "video-camera",
    onClick: onJoin,
    style: {
      flex: 1
    }
  }, "Join consultation"), /*#__PURE__*/React.createElement(Button, {
    size: "m",
    variant: "secondary"
  }, "Reschedule"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(3,1fr)",
      gap: 10
    }
  }, [["calendar-plus", "Book a visit", onBook], ["chat-circle-text", "Message care team", null], ["pill", "Prescriptions", null]].map(([icon, label, fn]) => /*#__PURE__*/React.createElement("button", {
    key: label,
    type: "button",
    onClick: fn || undefined,
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: 10,
      padding: "14px 12px",
      minHeight: 92,
      background: "var(--surface-card)",
      border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-card)",
      boxShadow: "var(--shadow-1)",
      cursor: "pointer",
      textAlign: "left"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: icon,
    size: 20,
    color: "var(--text-brand)"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "13px",
      fontWeight: 600,
      color: "var(--text-strong)",
      lineHeight: 1.3
    }
  }, label)))), /*#__PURE__*/React.createElement(Toast, {
    inline: true,
    tone: "warning",
    title: "One result needs your attention",
    message: "Vitamin D was below the reference range on 2 May.",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "s",
      onClick: onRecords
    }, "Open result")
  }), /*#__PURE__*/React.createElement(SectionLabel, {
    action: /*#__PURE__*/React.createElement("a", {
      href: "#",
      onClick: e => {
        e.preventDefault();
        onRecords();
      },
      style: {
        fontSize: "13.5px"
      }
    }, "See all")
  }, "Recent activity"), /*#__PURE__*/React.createElement(Card, {
    padding: "none"
  }, [{
    icon: "test-tube",
    title: "Full blood count",
    meta: "Reported 3 May, Kalvebod Laboratory",
    badge: ["confirmed", "Normal"]
  }, {
    icon: "file-text",
    title: "Cardiology letter",
    meta: "Dr Vermeer, 28 April",
    badge: ["neutral", "Read"]
  }, {
    icon: "pill",
    title: "Ramipril 5mg renewed",
    meta: "Collected 21 April, Apotek Nord",
    badge: ["neutral", "Active"]
  }].map((r, i) => /*#__PURE__*/React.createElement("div", {
    key: r.title,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "14px 16px",
      borderTop: i ? "1px solid var(--border-subtle)" : "none"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 36,
      height: 36,
      borderRadius: "var(--radius-pill)",
      background: "var(--surface-sunken)",
      color: "var(--text-brand)",
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: r.icon,
    size: 18
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, r.title), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12.5px",
      color: "var(--text-muted)"
    }
  }, r.meta)), /*#__PURE__*/React.createElement(Badge, {
    tone: r.badge[0],
    size: "s"
  }, r.badge[1])))), /*#__PURE__*/React.createElement(SectionLabel, null, "Your care team"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    icon: "stethoscope"
  }, "Dr Ilse Vermeer, Cardiology"), /*#__PURE__*/React.createElement(Tag, {
    icon: "stethoscope"
  }, "Dr Tobias Krogh, General practice"), /*#__PURE__*/React.createElement(Tag, {
    icon: "first-aid"
  }, "Penicillin allergy"))));
}
window.HomeScreen = HomeScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/HomeScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/RecordsScreen.jsx
try { (() => {
const {
  Card,
  Badge,
  Tabs,
  Tag,
  Icon,
  IconButton,
  Button,
  Tooltip,
  Switch
} = window.HaldenHealthDesignSystem_a48a34;
const recordResults = [{
  name: "Haemoglobin",
  value: "13.8",
  unit: "g/dL",
  range: "12.0 to 15.5",
  tone: "confirmed",
  state: "Normal"
}, {
  name: "Vitamin D",
  value: "38",
  unit: "nmol/L",
  range: "50 to 125",
  tone: "urgent",
  state: "Low"
}, {
  name: "HbA1c",
  value: "38",
  unit: "mmol/mol",
  range: "20 to 41",
  tone: "confirmed",
  state: "Normal"
}, {
  name: "LDL cholesterol",
  value: "3.1",
  unit: "mmol/L",
  range: "below 3.0",
  tone: "pending",
  state: "Borderline"
}];
function RecordsScreen() {
  const [tab, setTab] = React.useState("results");
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(AppHeader, {
    title: "Your record",
    subtitle: "Marit Solheim, HH-482106",
    right: /*#__PURE__*/React.createElement(IconButton, {
      icon: "download-simple",
      label: "Download record"
    })
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "0 20px"
    }
  }, /*#__PURE__*/React.createElement(Tabs, {
    value: tab,
    onChange: setTab,
    size: "s",
    items: [{
      value: "summary",
      label: "Summary"
    }, {
      value: "results",
      label: "Results",
      count: 2
    }, {
      value: "meds",
      label: "Medications"
    }, {
      value: "sharing",
      label: "Sharing"
    }]
  })), /*#__PURE__*/React.createElement(ScrollArea, {
    style: {
      paddingTop: 14
    }
  }, tab === "results" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Full blood count",
    subtitle: "Collected 2 May, reported 3 May",
    action: /*#__PURE__*/React.createElement(Badge, {
      tone: "urgent",
      size: "s"
    }, "1 flagged")
  }, recordResults.map((r, i) => /*#__PURE__*/React.createElement("div", {
    key: r.name,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "12px 16px",
      borderTop: i ? "1px solid var(--border-subtle)" : "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, r.name), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)"
    }
  }, "Reference ", r.range)), /*#__PURE__*/React.createElement(Tooltip, {
    label: `Reference ${r.range} ${r.unit}`,
    placement: "left"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "15px",
      fontWeight: 500,
      color: r.tone === "urgent" ? "var(--text-danger)" : "var(--text-strong)"
    }
  }, r.value, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "11.5px",
      color: "var(--text-muted)"
    }
  }, r.unit))), /*#__PURE__*/React.createElement(Badge, {
    tone: r.tone,
    size: "s"
  }, r.state)))), /*#__PURE__*/React.createElement(Card, {
    title: "Note from Dr Vermeer",
    subtitle: "3 May, 16:12"
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      lineHeight: 1.55,
      color: "var(--text-body)"
    }
  }, "Vitamin D is low, which is common at this latitude in spring. Start a 20 microgram daily supplement and we will retest in three months."))) : null, tab === "summary" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Card, {
    title: "Conditions and allergies"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Tag, {
    icon: "heartbeat"
  }, "Hypertension, 2021"), /*#__PURE__*/React.createElement(Tag, {
    icon: "first-aid"
  }, "Penicillin allergy"), /*#__PURE__*/React.createElement(Tag, {
    icon: "drop"
  }, "Iron deficiency, resolved"))), /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Vitals",
    subtitle: "Home readings, last 30 days"
  }, [["Blood pressure", "128/78", "mmHg", "2 May"], ["Resting heart rate", "64", "bpm", "2 May"], ["Weight", "68.4", "kg", "28 April"]].map(([n, v, u, d], i) => /*#__PURE__*/React.createElement("div", {
    key: n,
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      padding: "12px 16px",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)"
    }
  }, d)), /*#__PURE__*/React.createElement("span", {
    className: "tabular",
    style: {
      fontFamily: "var(--font-mono)",
      fontSize: "15px",
      color: "var(--text-strong)"
    }
  }, v, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: "11.5px",
      color: "var(--text-muted)"
    }
  }, u)))))) : null, tab === "meds" ? /*#__PURE__*/React.createElement(Card, {
    padding: "none",
    title: "Current medications",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      size: "s",
      iconLeft: "arrows-clockwise"
    }, "Renew")
  }, [["Ramipril 5mg", "One tablet each morning", "Renewed 21 April"], ["Colecalciferol 20 micrograms", "One capsule daily", "Started 3 May"], ["Salbutamol inhaler", "As needed, up to four times daily", "Renewed 2 March"]].map(([n, dose, meta]) => /*#__PURE__*/React.createElement("div", {
    key: n,
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 12,
      padding: "13px 16px",
      borderTop: "1px solid var(--border-subtle)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 34,
      height: 34,
      borderRadius: "var(--radius-pill)",
      background: "var(--surface-brand-subtle)",
      color: "var(--text-brand)",
      flex: "none"
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "pill",
    size: 17
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "14.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, n), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13px",
      color: "var(--text-body)"
    }
  }, dose), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "12px",
      color: "var(--text-muted)",
      marginTop: 2
    }
  }, meta))))) : null, tab === "sharing" ? /*#__PURE__*/React.createElement(Card, {
    title: "Who can see your record",
    subtitle: "You can revoke access at any time"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 16,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Switch, {
    checked: true,
    label: "Dr Ilse Vermeer, Cardiology",
    description: "Full record. Access reviewed 1 May."
  }), /*#__PURE__*/React.createElement(Switch, {
    checked: true,
    label: "Dr Tobias Krogh, General practice",
    description: "Full record, as your registered clinician."
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Kalvebod Physiotherapy",
    description: "Referral letters and imaging only."
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Anonymised research use",
    description: "Never includes your name or patient number."
  }))) : null));
}
window.RecordsScreen = RecordsScreen;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/RecordsScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/Shell.jsx
try { (() => {
const HH = window.HaldenHealthDesignSystem_a48a34;
function StatusBar() {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "10px 22px 2px",
      fontSize: "12.5px",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "tabular"
  }, "09:04"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      gap: 6,
      alignItems: "center",
      color: "var(--text-body)"
    }
  }, /*#__PURE__*/React.createElement(HH.Icon, {
    name: "cell-signal-full",
    size: 14
  }), /*#__PURE__*/React.createElement(HH.Icon, {
    name: "wifi-high",
    size: 14
  }), /*#__PURE__*/React.createElement(HH.Icon, {
    name: "battery-high",
    size: 16
  })));
}
function AppHeader({
  title,
  subtitle,
  right,
  back,
  onBack
}) {
  return /*#__PURE__*/React.createElement("header", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "8px 20px 14px"
    }
  }, back ? /*#__PURE__*/React.createElement(HH.IconButton, {
    icon: "arrow-left",
    label: "Back",
    onClick: onBack,
    style: {
      marginLeft: -8
    }
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, subtitle ? /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: "13.5px",
      color: "var(--text-muted)"
    }
  }, subtitle) : null, /*#__PURE__*/React.createElement("h1", {
    style: {
      fontSize: "var(--text-title-l-size)",
      lineHeight: "var(--text-title-l-lh)",
      letterSpacing: "var(--text-title-l-track)",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, title)), right);
}
const patientTabs = [{
  key: "home",
  icon: "house",
  label: "Home"
}, {
  key: "book",
  icon: "calendar-plus",
  label: "Book"
}, {
  key: "records",
  icon: "folder-simple",
  label: "Records"
}, {
  key: "account",
  icon: "user",
  label: "Account"
}];
function BottomNav({
  tab,
  onTab
}) {
  return /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "grid",
      gridTemplateColumns: "repeat(4,1fr)",
      borderTop: "1px solid var(--border-subtle)",
      background: "var(--surface-glass)",
      backdropFilter: "var(--blur-glass)",
      padding: "6px 8px 10px"
    }
  }, patientTabs.map(t => {
    const on = tab === t.key;
    return /*#__PURE__*/React.createElement("button", {
      key: t.key,
      type: "button",
      onClick: () => onTab(t.key),
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 3,
        minHeight: 48,
        padding: "6px 0",
        border: "none",
        background: "transparent",
        cursor: "pointer",
        color: on ? "var(--text-brand)" : "var(--text-muted)"
      }
    }, /*#__PURE__*/React.createElement(HH.Icon, {
      name: t.icon,
      size: 22,
      weight: on ? "fill" : "regular"
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: "11px",
        fontWeight: on ? 600 : 500
      }
    }, t.label));
  }));
}
function PhoneFrame({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 402,
      height: 844,
      background: "var(--surface-page)",
      borderRadius: 42,
      border: "1px solid var(--border-default)",
      boxShadow: "var(--shadow-4)",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      position: "relative"
    }
  }, children);
}
function ScrollArea({
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: "auto",
      padding: "0 20px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 14,
      ...style
    }
  }, children);
}
function SectionLabel({
  children,
  action
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      justifyContent: "space-between",
      marginTop: 6
    }
  }, /*#__PURE__*/React.createElement("h2", {
    style: {
      fontSize: "var(--text-title-s-size)",
      fontWeight: 600,
      color: "var(--text-strong)"
    }
  }, children), action);
}
function Avatar({
  seed,
  size = 40,
  name
}) {
  return /*#__PURE__*/React.createElement("img", {
    src: `https://picsum.photos/seed/${seed}/120/120`,
    alt: name || "",
    style: {
      width: size,
      height: size,
      borderRadius: "var(--radius-pill)",
      objectFit: "cover",
      flex: "none"
    }
  });
}
Object.assign(window, {
  HH,
  StatusBar,
  AppHeader,
  BottomNav,
  PhoneFrame,
  ScrollArea,
  SectionLabel,
  Avatar
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/Shell.jsx", error: String((e && e.message) || e) }); }

// ui_kits/patient-app/app.jsx
try { (() => {
const {
  Toast
} = window.HaldenHealthDesignSystem_a48a34;
function PatientApp() {
  const [tab, setTab] = React.useState("home");
  const [view, setView] = React.useState("home");
  const [confirmation, setConfirmation] = React.useState(null);
  const go = t => {
    setTab(t);
    setView(t);
  };
  return /*#__PURE__*/React.createElement(PhoneFrame, null, view === "consult" ? /*#__PURE__*/React.createElement(ConsultScreen, {
    onLeave: () => {
      setView("home");
      setTab("home");
    }
  }) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(StatusBar, null), view === "home" ? /*#__PURE__*/React.createElement(HomeScreen, {
    onJoin: () => setView("consult"),
    onBook: () => go("book"),
    onRecords: () => go("records")
  }) : null, view === "book" ? /*#__PURE__*/React.createElement(BookingScreen, {
    onConfirm: d => {
      setConfirmation(d);
      go("home");
    }
  }) : null, view === "records" ? /*#__PURE__*/React.createElement(RecordsScreen, null) : null, view === "account" ? /*#__PURE__*/React.createElement(AccountScreen, null) : null, /*#__PURE__*/React.createElement(BottomNav, {
    tab: tab,
    onTab: go
  })), confirmation ? /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 90,
      zIndex: 20
    }
  }, /*#__PURE__*/React.createElement(Toast, {
    tone: "success",
    title: "Appointment booked",
    message: `${confirmation.day}, ${confirmation.time} with Dr Tobias Krogh.`,
    onDismiss: () => setConfirmation(null),
    style: {
      maxWidth: "none"
    }
  })) : null);
}
ReactDOM.createRoot(document.getElementById("root")).render(/*#__PURE__*/React.createElement(PatientApp, null));
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/patient-app/app.jsx", error: String((e && e.message) || e) }); }

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Card = __ds_scope.Card;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.Tag = __ds_scope.Tag;

__ds_ns.Dialog = __ds_scope.Dialog;

__ds_ns.Toast = __ds_scope.Toast;

__ds_ns.Tooltip = __ds_scope.Tooltip;

__ds_ns.Checkbox = __ds_scope.Checkbox;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Radio = __ds_scope.Radio;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.Tabs = __ds_scope.Tabs;

})();
