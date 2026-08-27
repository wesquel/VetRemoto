const { Button, Card, Badge, Tabs, Icon, IconButton, Input, Toast, Tooltip } = window.HaldenHealthDesignSystem_a48a34;

const scheduleDay = [
  { time: "08:40", dur: "20 min", patient: "Aksel Bråten", seed: "halden-aksel", reason: "Blood pressure review", channel: "video", state: ["neutral", "Completed"] },
  { time: "09:00", dur: "15 min", patient: "Nadia Farsani", seed: "halden-nadia", reason: "Eczema follow-up", channel: "phone", state: ["neutral", "Completed"] },
  { time: "09:20", dur: "20 min", patient: "Marit Solheim", seed: "halden-marit", reason: "Vitamin D result, ramipril review", channel: "video", state: ["live", "In waiting room"], now: true },
  { time: "09:45", dur: "20 min", patient: "Henrik Lindqvist", seed: "halden-henrik", reason: "Persistent cough, three weeks", channel: "video", state: ["confirmed", "Confirmed"] },
  { time: "10:10", dur: "30 min", patient: "Yusuf Demir", seed: "halden-yusuf", reason: "New patient, diabetes handover", channel: "clinic", state: ["confirmed", "Confirmed"] },
  { time: "10:45", dur: "15 min", patient: "Ingrid Halvorsen", seed: "halden-ingrid", reason: "Repeat prescription", channel: "phone", state: ["pending", "Awaiting confirmation"] },
  { time: "11:15", dur: "20 min", patient: "Otto Rasmussen", seed: "halden-otto", reason: "Knee pain after fall", channel: "clinic", state: ["confirmed", "Confirmed"] }
];
const channelIcon = { video: "video-camera", phone: "phone", clinic: "buildings" };

function ScheduleScreen({ onOpenPatient, onStartConsult }) {
  const [range, setRange] = React.useState("day");
  return (
    <>
      <TopBar
        title="Thursday 14 May"
        subtitle="11 appointments, 2 completed, 1 patient waiting"
        actions={<>
          <Input size="s" iconLeft="magnifying-glass" placeholder="Search patients" style={{ width: 220 }} />
          <Button variant="secondary" size="s" iconLeft="calendar-plus">Add slot</Button>
          <Button size="s" iconLeft="video-camera" onClick={onStartConsult}>Start next consultation</Button>
        </>}
        tabs={<Tabs variant="segmented" size="s" value={range} onChange={setRange}
          items={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
          style={{ display: "inline-flex", marginBottom: 14 }} />}
      />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0,1fr) 320px", gap: 0, overflow: "hidden" }}>
        <Panel>
          <Toast inline tone="info" title="Marit Solheim is in the waiting room"
            message="Joined at 09:12 for the 09:20 video consultation."
            action={<Button size="s" iconLeft="video-camera" onClick={onStartConsult}>Admit and start</Button>} />
          <Card padding="none">
            {scheduleDay.map((a, i) => (
              <div key={a.time} onClick={() => onOpenPatient(a)}
                style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 18px", cursor: "pointer",
                  borderTop: i ? "1px solid var(--border-subtle)" : "none",
                  background: a.now ? "var(--surface-brand-subtle)" : "transparent" }}>
                <div style={{ width: 62, flex: "none" }}>
                  <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "14px", fontWeight: 500, color: "var(--text-strong)" }}>{a.time}</p>
                  <p style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{a.dur}</p>
                </div>
                <ConsoleAvatar seed={a.seed} name={a.patient} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "15px", fontWeight: 600, color: "var(--text-strong)" }}>{a.patient}</p>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.reason}</p>
                </div>
                <Tooltip label={a.channel === "video" ? "Video consultation" : a.channel === "phone" ? "Phone call" : "In person, Kalvebod Clinic"}>
                  <span style={{ display: "inline-flex", color: "var(--text-muted)" }}><Icon name={channelIcon[a.channel]} size={18} /></span>
                </Tooltip>
                <Badge tone={a.state[0]} size="s" dot={a.state[0] === "live"}>{a.state[1]}</Badge>
                <IconButton icon="dots-three-vertical" label="Appointment actions" size="s" />
              </div>
            ))}
          </Card>
        </Panel>
        <aside style={{ borderLeft: "1px solid var(--border-subtle)", background: "var(--surface-card)", overflowY: "auto", padding: "22px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <p style={{ fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "var(--text-faint)" }}>Needs review</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {[["Vitamin D, low", "Marit Solheim", "urgent"], ["LDL 3.1, borderline", "Aksel Bråten", "pending"], ["Chest x-ray report", "Henrik Lindqvist", "pending"], ["HbA1c 44", "Yusuf Demir", "pending"]].map(([t, p, tone]) => (
                <div key={t} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-card)" }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--text-strong)" }}>{t}</p>
                    <p style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{p}</p>
                  </div>
                  <Badge tone={tone} size="s">{tone === "urgent" ? "Urgent" : "Review"}</Badge>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "var(--text-faint)" }}>Today at a glance</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
              {[["11", "appointments"], ["4", "results to sign"], ["2", "messages"], ["18", "min average"]].map(([n, l]) => (
                <div key={l} style={{ padding: "12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-card)" }}>
                  <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "20px", fontWeight: 500, color: "var(--text-strong)" }}>{n}</p>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>{l}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

window.ScheduleScreen = ScheduleScreen;
