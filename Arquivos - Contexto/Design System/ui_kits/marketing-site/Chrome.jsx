const M = window.HaldenHealthDesignSystem_a48a34;

const siteNav = ["For patients", "For clinics", "Security", "Pricing", "Support"];

function SiteNav() {
  const [hover, setHover] = React.useState(null);
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 40, height: 72, display: "flex", alignItems: "center", background: "var(--surface-glass)", backdropFilter: "var(--blur-glass)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ width: "100%", maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "flex", alignItems: "center", gap: 32 }}>
        <span style={{ fontSize: "18px", fontWeight: 600, letterSpacing: "-0.018em", color: "var(--teal-700)" }}>Halden <span style={{ color: "var(--teal-500)" }}>Health</span></span>
        <nav style={{ display: "flex", alignItems: "center", gap: 26, flex: 1 }}>
          {siteNav.map(n => (
            <a key={n} href="#" onClick={e => e.preventDefault()}
              onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(null)}
              style={{ fontSize: "14.5px", fontWeight: 500, color: hover === n ? "var(--text-strong)" : "var(--text-body)", borderBottom: "none", whiteSpace: "nowrap" }}>{n}</a>
          ))}
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <M.Button variant="ghost" size="s">Sign in</M.Button>
          <M.Button size="s">Book a visit</M.Button>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  const cols = [
    ["Patients", ["Book a visit", "Video consultations", "Your record", "Prescriptions"]],
    ["Clinics", ["Clinician console", "Scheduling", "Integrations", "Onboarding"]],
    ["Company", ["About", "Security", "Careers", "Press"]],
    ["Legal", ["Privacy notice", "Terms", "Data processing", "Accessibility"]]
  ];
  return (
    <footer style={{ background: "var(--teal-900)", color: "rgb(255 255 255 / .74)", padding: "56px 0 32px" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1.4fr repeat(4,1fr)", gap: 32 }}>
        <div>
          <p style={{ fontSize: "18px", fontWeight: 600, letterSpacing: "-0.018em", color: "#fff" }}>Halden <span style={{ color: "var(--teal-300)" }}>Health</span></p>
          <p style={{ fontSize: "13.5px", lineHeight: 1.6, marginTop: 10, maxWidth: "30ch" }}>Remote care for 240 clinics across Denmark, Norway and Sweden.</p>
        </div>
        {cols.map(([h, links]) => (
          <div key={h}>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "#fff", marginBottom: 10 }}>{h}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {links.map(l => <a key={l} href="#" onClick={e => e.preventDefault()} style={{ fontSize: "13.5px", color: "rgb(255 255 255 / .68)", borderBottom: "none" }}>{l}</a>)}
            </div>
          </div>
        ))}
      </div>
      <div style={{ maxWidth: 1240, margin: "36px auto 0", padding: "18px 32px 0", borderTop: "1px solid var(--border-inverse)", display: "flex", justifyContent: "space-between", fontSize: "12.5px", color: "rgb(255 255 255 / .55)" }}>
        <span>Halden Health ApS, Islands Brygge 42, Copenhagen</span>
        <span>ISO 27001 certified. GDPR compliant.</span>
      </div>
    </footer>
  );
}

Object.assign(window, { M, SiteNav, SiteFooter });
