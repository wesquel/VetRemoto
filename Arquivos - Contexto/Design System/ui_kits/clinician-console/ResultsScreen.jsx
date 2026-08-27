const { Toast, Card, Badge, Button, Tabs, Input, Icon, IconButton } = window.HaldenHealthDesignSystem_a48a34;

const resultsQueue = [
  { patient: "Marit Solheim", seed: "halden-marit", test: "Vitamin D", value: "38 nmol/L", flag: "urgent", state: "Low", when: "3 May" },
  { patient: "Aksel Bråten", seed: "halden-aksel", test: "LDL cholesterol", value: "3.1 mmol/L", flag: "pending", state: "Borderline", when: "3 May" },
  { patient: "Henrik Lindqvist", seed: "halden-henrik", test: "Chest x-ray", value: "Report attached", flag: "pending", state: "Review", when: "2 May" },
  { patient: "Yusuf Demir", seed: "halden-yusuf", test: "HbA1c", value: "44 mmol/mol", flag: "pending", state: "Raised", when: "2 May" },
  { patient: "Ingrid Halvorsen", seed: "halden-ingrid", test: "Full blood count", value: "14 markers normal", flag: "confirmed", state: "Normal", when: "1 May" }
];

function ResultsScreen({ onOpenPatient }) {
  const [filter, setFilter] = React.useState("review");
  const rows = filter === "review" ? resultsQueue.filter(r => r.flag !== "confirmed") : resultsQueue;
  return (
    <>
      <TopBar title="Results" subtitle="4 results waiting for sign-off"
        actions={<>
          <Input size="s" iconLeft="magnifying-glass" placeholder="Search results" style={{ width: 220 }} />
          <Button variant="secondary" size="s" iconLeft="check">Sign off all normal</Button>
        </>}
        tabs={<Tabs value={filter} onChange={setFilter} items={[
          { value: "review", label: "Needs review", count: 4 },
          { value: "all", label: "All results" }
        ]} />} />
      <Panel>
        <Toast inline tone="warning" title="One result is outside the reference range"
          message="Vitamin D for Marit Solheim, 38 nmol/L on 2 May. Not yet shared with the patient." />
        <Card padding="none">
          {rows.map((r, i) => (
            <div key={r.test + r.patient} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 18px", borderTop: i ? "1px solid var(--border-subtle)" : "none" }}>
              <ConsoleAvatar seed={r.seed} name={r.patient} />
              <div style={{ width: 190, flex: "none" }}>
                <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{r.patient}</p>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{r.when}</p>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "14px", color: "var(--text-body)" }}>{r.test}</p>
                <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "12.5px", color: r.flag === "urgent" ? "var(--text-danger)" : "var(--text-muted)" }}>{r.value}</p>
              </div>
              <Badge tone={r.flag} size="s">{r.state}</Badge>
              <Button variant="secondary" size="s" onClick={() => onOpenPatient({ patient: r.patient, seed: r.seed, reason: `${r.test} review` })}>Open</Button>
              <IconButton icon="check" label="Sign off" size="s" tone="brand" />
            </div>
          ))}
        </Card>
      </Panel>
    </>
  );
}

window.ResultsScreen = ResultsScreen;
