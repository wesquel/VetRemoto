const { Card, Badge, Tabs, Tag, Icon, IconButton, Button, Tooltip, Switch } = window.HaldenHealthDesignSystem_a48a34;

const recordResults = [
  { name: "Haemoglobin", value: "13.8", unit: "g/dL", range: "12.0 to 15.5", tone: "confirmed", state: "Normal" },
  { name: "Vitamin D", value: "38", unit: "nmol/L", range: "50 to 125", tone: "urgent", state: "Low" },
  { name: "HbA1c", value: "38", unit: "mmol/mol", range: "20 to 41", tone: "confirmed", state: "Normal" },
  { name: "LDL cholesterol", value: "3.1", unit: "mmol/L", range: "below 3.0", tone: "pending", state: "Borderline" }
];

function RecordsScreen() {
  const [tab, setTab] = React.useState("results");
  return (
    <>
      <AppHeader title="Your record" subtitle="Marit Solheim, HH-482106"
        right={<IconButton icon="download-simple" label="Download record" />} />
      <div style={{ padding: "0 20px" }}>
        <Tabs value={tab} onChange={setTab} size="s" items={[
          { value: "summary", label: "Summary" },
          { value: "results", label: "Results", count: 2 },
          { value: "meds", label: "Medications" },
          { value: "sharing", label: "Sharing" }
        ]} />
      </div>
      <ScrollArea style={{ paddingTop: 14 }}>
        {tab === "results" ? (
          <>
            <Card padding="none" title="Full blood count" subtitle="Collected 2 May, reported 3 May"
              action={<Badge tone="urgent" size="s">1 flagged</Badge>}>
              {recordResults.map((r, i) => (
                <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderTop: i ? "1px solid var(--border-subtle)" : "1px solid var(--border-subtle)" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{r.name}</p>
                    <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Reference {r.range}</p>
                  </div>
                  <Tooltip label={`Reference ${r.range} ${r.unit}`} placement="left">
                    <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "15px", fontWeight: 500, color: r.tone === "urgent" ? "var(--text-danger)" : "var(--text-strong)" }}>{r.value} <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{r.unit}</span></span>
                  </Tooltip>
                  <Badge tone={r.tone} size="s">{r.state}</Badge>
                </div>
              ))}
            </Card>
            <Card title="Note from Dr Vermeer" subtitle="3 May, 16:12">
              <p style={{ fontSize: "14.5px", lineHeight: 1.55, color: "var(--text-body)" }}>Vitamin D is low, which is common at this latitude in spring. Start a 20 microgram daily supplement and we will retest in three months.</p>
            </Card>
          </>
        ) : null}

        {tab === "summary" ? (
          <>
            <Card title="Conditions and allergies">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Tag icon="heartbeat">Hypertension, 2021</Tag>
                <Tag icon="first-aid">Penicillin allergy</Tag>
                <Tag icon="drop">Iron deficiency, resolved</Tag>
              </div>
            </Card>
            <Card padding="none" title="Vitals" subtitle="Home readings, last 30 days">
              {[["Blood pressure", "128/78", "mmHg", "2 May"], ["Resting heart rate", "64", "bpm", "2 May"], ["Weight", "68.4", "kg", "28 April"]].map(([n, v, u, d], i) => (
                <div key={n} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 16px", borderTop: "1px solid var(--border-subtle)" }}>
                  <div><p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{n}</p><p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{d}</p></div>
                  <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "15px", color: "var(--text-strong)" }}>{v} <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{u}</span></span>
                </div>
              ))}
            </Card>
          </>
        ) : null}

        {tab === "meds" ? (
          <Card padding="none" title="Current medications" action={<Button variant="ghost" size="s" iconLeft="arrows-clockwise">Renew</Button>}>
            {[["Ramipril 5mg", "One tablet each morning", "Renewed 21 April"], ["Colecalciferol 20 micrograms", "One capsule daily", "Started 3 May"], ["Salbutamol inhaler", "As needed, up to four times daily", "Renewed 2 March"]].map(([n, dose, meta]) => (
              <div key={n} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 16px", borderTop: "1px solid var(--border-subtle)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: "var(--radius-pill)", background: "var(--surface-brand-subtle)", color: "var(--text-brand)", flex: "none" }}><Icon name="pill" size={17} /></span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{n}</p>
                  <p style={{ fontSize: "13px", color: "var(--text-body)" }}>{dose}</p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>{meta}</p>
                </div>
              </div>
            ))}
          </Card>
        ) : null}

        {tab === "sharing" ? (
          <Card title="Who can see your record" subtitle="You can revoke access at any time">
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 4 }}>
              <Switch checked label="Dr Ilse Vermeer, Cardiology" description="Full record. Access reviewed 1 May." />
              <Switch checked label="Dr Tobias Krogh, General practice" description="Full record, as your registered clinician." />
              <Switch label="Kalvebod Physiotherapy" description="Referral letters and imaging only." />
              <Switch label="Anonymised research use" description="Never includes your name or patient number." />
            </div>
          </Card>
        ) : null}
      </ScrollArea>
    </>
  );
}

window.RecordsScreen = RecordsScreen;
