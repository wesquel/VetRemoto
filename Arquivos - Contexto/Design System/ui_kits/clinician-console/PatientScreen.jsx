const { Button, Card, Badge, Tabs, Tag, Icon, IconButton, Input, Toast, Tooltip, Checkbox } = window.HaldenHealthDesignSystem_a48a34;

const patientResults = [
  ["Haemoglobin", "13.8", "g/dL", "12.0 to 15.5", "confirmed", "Normal"],
  ["Vitamin D", "38", "nmol/L", "50 to 125", "urgent", "Low"],
  ["HbA1c", "38", "mmol/mol", "20 to 41", "confirmed", "Normal"],
  ["LDL cholesterol", "3.1", "mmol/L", "below 3.0", "pending", "Borderline"],
  ["eGFR", "92", "mL/min", "above 90", "confirmed", "Normal"]
];

function PatientScreen({ patient, onBack, onStartConsult }) {
  const [tab, setTab] = React.useState("summary");
  const [note, setNote] = React.useState("Reviewed home BP log, mean 128/78. Continue ramipril 5mg. Vitamin D 38, start colecalciferol 20 micrograms daily, retest in three months.");
  return (
    <>
      <TopBar
        title={patient.patient}
        subtitle={`HH-482106 · Born 12 March 1979 · Registered at Kalvebod Clinic`}
        actions={<>
          <Button variant="ghost" size="s" iconLeft="arrow-left" onClick={onBack}>Back to schedule</Button>
          <Button variant="secondary" size="s" iconLeft="file-text">Write letter</Button>
          <Button size="s" iconLeft="video-camera" onClick={onStartConsult}>Start consultation</Button>
        </>}
        tabs={<Tabs value={tab} onChange={setTab} items={[
          { value: "summary", label: "Summary" },
          { value: "results", label: "Results", count: 2 },
          { value: "meds", label: "Medications" },
          { value: "notes", label: "Notes" }
        ]} />}
      />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", overflow: "hidden" }}>
        <Panel>
          {tab === "summary" ? (
            <>
              <Toast inline tone="warning" title="Vitamin D below reference range"
                message="38 nmol/L on 2 May, reference 50 to 125. Not yet shared with the patient."
                action={<Button variant="ghost" size="s">Review and share</Button>} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Card title="Problems" padding="default">
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <Tag icon="heartbeat">Hypertension, 2021</Tag><Tag icon="drop">Iron deficiency, resolved</Tag><Tag icon="first-aid">Penicillin allergy</Tag>
                  </div>
                </Card>
                <Card title="Home readings" subtitle="Last 30 days" padding="default">
                  <div style={{ display: "flex", gap: 20 }}>
                    {[["128/78", "mmHg"], ["64", "bpm"], ["68.4", "kg"]].map(([v, u]) => (
                      <div key={u}>
                        <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "19px", fontWeight: 500, color: "var(--text-strong)" }}>{v}</p>
                        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{u}</p>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 54, marginTop: 14 }}>
                    {[54, 61, 48, 66, 58, 70, 62, 57, 64, 60, 68, 55, 63, 59].map((h, i) => (
                      <div key={i} style={{ flex: 1, height: `${h}%`, background: i === 13 ? "var(--data-1)" : "var(--teal-200)", borderRadius: "var(--radius-xs)" }}></div>
                    ))}
                  </div>
                </Card>
              </div>
              <Card padding="none" title="Recent contacts">
                {[["14 May", "Video consultation", "Scheduled, 09:20"], ["3 May", "Result reviewed", "Full blood count"], ["28 April", "Cardiology letter", "Dr Ilse Vermeer"], ["21 April", "Prescription renewed", "Ramipril 5mg"]].map(([d, t, m]) => (
                  <div key={d + t} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 18px", borderTop: "1px solid var(--border-subtle)" }}>
                    <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "12.5px", color: "var(--text-muted)", width: 66, flex: "none" }}>{d}</span>
                    <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-strong)", flex: 1 }}>{t}</span>
                    <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>{m}</span>
                    <Icon name="caret-right" size={15} color="var(--text-faint)" />
                  </div>
                ))}
              </Card>
            </>
          ) : null}

          {tab === "results" ? (
            <Card padding="none" title="Full blood count" subtitle="Collected 2 May, reported 3 May by Kalvebod Laboratory"
              action={<div style={{ display: "flex", gap: 8 }}><Button variant="secondary" size="s" iconLeft="download-simple">PDF</Button><Button size="s" iconLeft="check">Sign off</Button></div>}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>{["Marker", "Value", "Reference", "State"].map(h => (
                    <th key={h} style={{ textAlign: h === "Marker" ? "left" : h === "State" ? "right" : "left", padding: "10px 18px", fontSize: "12px", fontWeight: 600, letterSpacing: "0.02em", textTransform: "uppercase", color: "var(--text-faint)", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)", background: "var(--surface-sunken)" }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {patientResults.map(([n, v, u, r, tone, state]) => (
                    <tr key={n}>
                      <td style={{ padding: "12px 18px", fontSize: "14px", fontWeight: 600, color: "var(--text-strong)", borderBottom: "1px solid var(--border-subtle)" }}>{n}</td>
                      <td className="tabular" style={{ padding: "12px 18px", fontFamily: "var(--font-mono)", fontSize: "13.5px", color: tone === "urgent" ? "var(--text-danger)" : "var(--text-strong)", borderBottom: "1px solid var(--border-subtle)" }}>{v} {u}</td>
                      <td style={{ padding: "12px 18px", fontSize: "13px", color: "var(--text-muted)", borderBottom: "1px solid var(--border-subtle)" }}>{r}</td>
                      <td style={{ padding: "12px 18px", textAlign: "right", borderBottom: "1px solid var(--border-subtle)" }}><Badge tone={tone} size="s">{state}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : null}

          {tab === "meds" ? (
            <Card padding="none" title="Current medications" action={<Button size="s" iconLeft="plus">Prescribe</Button>}>
              {[["Ramipril 5mg", "One tablet each morning", "Renewed 21 April, 6 months"], ["Colecalciferol 20 micrograms", "One capsule daily", "Started 3 May, 3 months"], ["Salbutamol 100 micrograms", "As needed, up to four times daily", "Renewed 2 March, 12 months"]].map(([n, d, m]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderTop: "1px solid var(--border-subtle)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: "var(--radius-pill)", background: "var(--surface-brand-subtle)", color: "var(--text-brand)", flex: "none" }}><Icon name="pill" size={17} /></span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{n}</p>
                    <p style={{ fontSize: "13px", color: "var(--text-body)" }}>{d}</p>
                  </div>
                  <span style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{m}</span>
                  <IconButton icon="dots-three-vertical" label="Medication actions" size="s" />
                </div>
              ))}
            </Card>
          ) : null}

          {tab === "notes" ? (
            <Card title="Consultation note" subtitle="14 May, draft">
              <Input multiline rows={8} value={note} onChange={e => setNote(e.target.value)} />
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                <Checkbox checked label="Share this note with the patient" description="Visible in their record as soon as you sign it." />
                <Checkbox label="Copy to Dr Ilse Vermeer, Cardiology" />
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <Button size="s" iconLeft="check">Sign and file</Button>
                <Button variant="secondary" size="s">Save draft</Button>
              </div>
            </Card>
          ) : null}
        </Panel>

        <aside style={{ borderLeft: "1px solid var(--border-subtle)", background: "var(--surface-card)", overflowY: "auto", padding: "22px 20px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <ConsoleAvatar seed={patient.seed} size={52} name={patient.patient} />
            <div>
              <p style={{ fontSize: "var(--text-title-s-size)", fontWeight: 600, color: "var(--text-strong)" }}>{patient.patient}</p>
              <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>47 years, she/her</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[["phone", "+45 31 47 62 18"], ["envelope-simple", "marit.solheim@kalvebod.example"], ["map-pin", "Islands Brygge 42, Copenhagen"], ["shield-check", "Nord Forsikring, 44-2018"]].map(([icon, v]) => (
              <div key={v} style={{ display: "flex", alignItems: "center", gap: 9, fontSize: "13px", color: "var(--text-body)" }}>
                <Icon name={icon} size={16} color="var(--text-faint)" />{v}
              </div>
            ))}
          </div>
          <div style={{ padding: "12px 14px", background: "var(--surface-danger-subtle)", border: "1px solid var(--red-100)", borderRadius: "var(--radius-card)" }}>
            <p style={{ display: "flex", alignItems: "center", gap: 7, fontSize: "13.5px", fontWeight: 600, color: "var(--text-danger)" }}><Icon name="warning" size={16} />Penicillin allergy</p>
            <p style={{ fontSize: "12.5px", color: "var(--text-body)", marginTop: 3 }}>Urticaria, recorded 2016 by Dr Krogh.</p>
          </div>
          <div>
            <p style={{ fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "var(--text-faint)", marginBottom: 8 }}>Reason for today</p>
            <p style={{ fontSize: "14px", color: "var(--text-body)", lineHeight: 1.55 }}>{patient.reason}</p>
          </div>
          <div>
            <p style={{ fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "var(--text-faint)", marginBottom: 8 }}>Care team</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[["halden-krogh", "Dr Tobias Krogh", "General practice"], ["halden-vermeer", "Dr Ilse Vermeer", "Cardiology"]].map(([s, n, r]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <ConsoleAvatar seed={s} size={30} name={n} />
                  <div><p style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--text-strong)" }}>{n}</p><p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{r}</p></div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

window.PatientScreen = PatientScreen;
