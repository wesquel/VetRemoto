const DS = window.HaldenHealthDesignSystem_a48a34;

const consoleNav = [
  { key: "schedule", icon: "calendar-dot", label: "Schedule", count: 11 },
  { key: "patients", icon: "users-three", label: "Patients" },
  { key: "results", icon: "test-tube", label: "Results", count: 4 },
  { key: "messages", icon: "chat-circle-text", label: "Messages", count: 2 },
  { key: "letters", icon: "file-text", label: "Letters" }
];

function Sidebar({ view, onView }) {
  const [hover, setHover] = React.useState(null);
  return (
    <aside style={{ width: 248, flex: "none", background: "var(--surface-inverse)", display: "flex", flexDirection: "column", padding: "18px 12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "0 10px 20px" }}>
        <span style={{ fontSize: "17px", fontWeight: 600, letterSpacing: "-0.015em", color: "#fff" }}>Halden <span style={{ color: "var(--teal-300)" }}>Health</span></span>
      </div>
      <p style={{ padding: "0 10px 8px", fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "rgb(255 255 255 / .45)" }}>Clinic</p>
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {consoleNav.map(n => {
          const on = view === n.key, hot = hover === n.key;
          return (
            <button key={n.key} type="button" onClick={() => onView(n.key)}
              onMouseEnter={() => setHover(n.key)} onMouseLeave={() => setHover(null)}
              style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 38, padding: "0 10px", border: "none", cursor: "pointer",
                background: on ? "rgb(255 255 255 / .12)" : hot ? "rgb(255 255 255 / .06)" : "transparent",
                color: on ? "#fff" : "rgb(255 255 255 / .74)", borderRadius: "var(--radius-control)",
                fontSize: "14.5px", fontWeight: on ? 600 : 500, transition: "var(--transition-control)" }}>
              <DS.Icon name={n.icon} size={18} />
              <span style={{ flex: 1, textAlign: "left" }}>{n.label}</span>
              {n.count ? <span className="tabular" style={{ padding: "1px 7px", fontSize: "11.5px", fontWeight: 600, borderRadius: "var(--radius-pill)", background: on ? "var(--teal-300)" : "rgb(255 255 255 / .14)", color: on ? "var(--teal-900)" : "#fff" }}>{n.count}</span> : null}
            </button>
          );
        })}
      </nav>
      <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 10, padding: "12px 10px 0", borderTop: "1px solid var(--border-inverse)" }}>
        <img src="https://picsum.photos/seed/halden-krogh/120/120" alt="Dr Tobias Krogh" style={{ width: 34, height: 34, borderRadius: "var(--radius-pill)", objectFit: "cover" }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: "13.5px", fontWeight: 600, color: "#fff" }}>Dr Tobias Krogh</p>
          <p style={{ fontSize: "12px", color: "rgb(255 255 255 / .6)" }}>General practice</p>
        </div>
        <DS.IconButton icon="gear" label="Settings" size="s" tone="onMedia" />
      </div>
    </aside>
  );
}

function TopBar({ title, subtitle, actions, tabs }) {
  return (
    <header style={{ padding: "18px 28px 0", background: "var(--surface-card)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: "var(--text-title-l-size)", lineHeight: "var(--text-title-l-lh)", letterSpacing: "var(--text-title-l-track)", fontWeight: 600, color: "var(--text-strong)" }}>{title}</h1>
          {subtitle ? <p style={{ fontSize: "13.5px", color: "var(--text-muted)", marginTop: 3 }}>{subtitle}</p> : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{actions}</div>
      </div>
      <div style={{ marginTop: 14 }}>{tabs}</div>
    </header>
  );
}

function ConsoleAvatar({ seed, size = 36, name }) {
  return <img src={`https://picsum.photos/seed/${seed}/120/120`} alt={name || ""} style={{ width: size, height: size, borderRadius: "var(--radius-pill)", objectFit: "cover", flex: "none" }} />;
}

function Panel({ children, style }) {
  return <div style={{ flex: 1, overflowY: "auto", padding: "22px 28px 28px", display: "flex", flexDirection: "column", gap: 18, ...style }}>{children}</div>;
}

Object.assign(window, { DS, Sidebar, TopBar, ConsoleAvatar, Panel });
