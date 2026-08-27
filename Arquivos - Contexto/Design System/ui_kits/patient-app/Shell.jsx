const HH = window.HaldenHealthDesignSystem_a48a34;

function StatusBar() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 22px 2px", fontSize: "12.5px", fontWeight: 600, color: "var(--text-strong)" }}>
      <span className="tabular">09:04</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center", color: "var(--text-body)" }}>
        <HH.Icon name="cell-signal-full" size={14} /><HH.Icon name="wifi-high" size={14} /><HH.Icon name="battery-high" size={16} />
      </span>
    </div>
  );
}

function AppHeader({ title, subtitle, right, back, onBack }) {
  return (
    <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 20px 14px" }}>
      {back ? <HH.IconButton icon="arrow-left" label="Back" onClick={onBack} style={{ marginLeft: -8 }} /> : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        {subtitle ? <p style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>{subtitle}</p> : null}
        <h1 style={{ fontSize: "var(--text-title-l-size)", lineHeight: "var(--text-title-l-lh)", letterSpacing: "var(--text-title-l-track)", fontWeight: 600, color: "var(--text-strong)" }}>{title}</h1>
      </div>
      {right}
    </header>
  );
}

const patientTabs = [
  { key: "home", icon: "house", label: "Home" },
  { key: "book", icon: "calendar-plus", label: "Book" },
  { key: "records", icon: "folder-simple", label: "Records" },
  { key: "account", icon: "user", label: "Account" }
];

function BottomNav({ tab, onTab }) {
  return (
    <nav style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", borderTop: "1px solid var(--border-subtle)", background: "var(--surface-glass)", backdropFilter: "var(--blur-glass)", padding: "6px 8px 10px" }}>
      {patientTabs.map(t => {
        const on = tab === t.key;
        return (
          <button key={t.key} type="button" onClick={() => onTab(t.key)}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minHeight: 48, padding: "6px 0", border: "none", background: "transparent", cursor: "pointer", color: on ? "var(--text-brand)" : "var(--text-muted)" }}>
            <HH.Icon name={t.icon} size={22} weight={on ? "fill" : "regular"} />
            <span style={{ fontSize: "11px", fontWeight: on ? 600 : 500 }}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function PhoneFrame({ children }) {
  return (
    <div style={{ width: 402, height: 844, background: "var(--surface-page)", borderRadius: 42, border: "1px solid var(--border-default)", boxShadow: "var(--shadow-4)", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative" }}>
      {children}
    </div>
  );
}

function ScrollArea({ children, style }) {
  return <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: 14, ...style }}>{children}</div>;
}

function SectionLabel({ children, action }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 6 }}>
      <h2 style={{ fontSize: "var(--text-title-s-size)", fontWeight: 600, color: "var(--text-strong)" }}>{children}</h2>
      {action}
    </div>
  );
}

function Avatar({ seed, size = 40, name }) {
  return <img src={`https://picsum.photos/seed/${seed}/120/120`} alt={name || ""} style={{ width: size, height: size, borderRadius: "var(--radius-pill)", objectFit: "cover", flex: "none" }} />;
}

Object.assign(window, { HH, StatusBar, AppHeader, BottomNav, PhoneFrame, ScrollArea, SectionLabel, Avatar });
