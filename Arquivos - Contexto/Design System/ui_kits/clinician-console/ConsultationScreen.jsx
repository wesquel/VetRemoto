const { Button, Badge, Icon, IconButton, Input, Tabs, Tag, Dialog, Tooltip, Checkbox } = window.HaldenHealthDesignSystem_a48a34;

function ConsultationScreen({ onEnd }) {
  const [muted, setMuted] = React.useState(false);
  const [notes, setNotes] = React.useState("Presenting: vitamin D result and BP review.\n\nHome BP mean 128/78 over 21 readings. No dizziness, no ankle swelling.");
  const [panel, setPanel] = React.useState("notes");
  const [confirmEnd, setConfirmEnd] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(372);
  React.useEffect(() => { const id = setInterval(() => setElapsed(e => e + 1), 1000); return () => clearInterval(id); }, []);
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div style={{ flex: 1, display: "grid", gridTemplateColumns: "minmax(0,1fr) 400px", overflow: "hidden", background: "var(--teal-900)" }}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column" }}>
        <img src="https://picsum.photos/seed/halden-marit-call/1200/900" alt="Marit Solheim on video" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "saturate(.95)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 130, background: "var(--scrim-top)" }}></div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 170, background: "var(--scrim-bottom)" }}></div>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, padding: "18px 22px" }}>
          <Badge tone="live" dot>{mmss}</Badge>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: "15px", fontWeight: 600, color: "#fff" }}>Marit Solheim, 09:20 video consultation</p>
            <p style={{ fontSize: "12.5px", color: "rgb(255 255 255 / .72)" }}>Recording off. Encrypted end to end.</p>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "0 10px", height: 26, borderRadius: "var(--radius-pill)", background: "rgb(255 255 255 / .16)", color: "#fff", fontSize: "12.5px", fontWeight: 600 }}>
            <Icon name="lock-simple" size={13} />Encrypted
          </span>
        </div>
        <div style={{ position: "absolute", left: 22, bottom: 96, width: 150, height: 100, borderRadius: "var(--radius-lg)", overflow: "hidden", border: "1px solid rgb(255 255 255 / .28)" }}>
          <img src="https://picsum.photos/seed/halden-krogh-selfview/300/200" alt="Your camera" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div style={{ position: "relative", marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: "0 22px 24px" }}>
          <IconButton icon={muted ? "microphone-slash" : "microphone"} label={muted ? "Unmute" : "Mute"} size="l" shape="round" tone="onMedia" onClick={() => setMuted(!muted)} />
          <IconButton icon="video-camera" label="Turn camera off" size="l" shape="round" tone="onMedia" />
          <IconButton icon="monitor-arrow-up" label="Share screen" size="l" shape="round" tone="onMedia" />
          <IconButton icon="record" label="Start recording" size="l" shape="round" tone="onMedia" />
          <IconButton icon="phone-x" label="End consultation" size="l" shape="round" tone="onMedia" onClick={() => setConfirmEnd(true)} style={{ background: "var(--red-500)", color: "#fff" }} />
        </div>
      </div>

      <aside style={{ background: "var(--surface-card)", borderLeft: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px 0" }}>
          <Tabs size="s" value={panel} onChange={setPanel} items={[
            { value: "notes", label: "Notes" },
            { value: "record", label: "Record" },
            { value: "chat", label: "Chat", count: 1 }
          ]} />
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
          {panel === "notes" ? (
            <>
              <Input label="Consultation note" multiline rows={10} value={notes} onChange={e => setNotes(e.target.value)} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Button variant="secondary" size="s" iconLeft="pill">Prescribe</Button>
                <Button variant="secondary" size="s" iconLeft="test-tube">Order test</Button>
                <Button variant="secondary" size="s" iconLeft="file-text">Referral</Button>
              </div>
              <Checkbox checked label="Share note with patient after sign-off" />
              <Button size="s" iconLeft="check">Sign and file note</Button>
            </>
          ) : null}
          {panel === "record" ? (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Tag icon="heartbeat">Hypertension, 2021</Tag><Tag icon="first-aid">Penicillin allergy</Tag>
              </div>
              {[["Vitamin D", "38 nmol/L", "urgent", "Low"], ["Blood pressure, home mean", "128/78 mmHg", "confirmed", "At target"], ["Ramipril 5mg", "Renewed 21 April", "neutral", "Active"]].map(([n, v, tone, s]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-card)" }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--text-strong)" }}>{n}</p>
                    <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "12.5px", color: "var(--text-muted)" }}>{v}</p>
                  </div>
                  <Badge tone={tone} size="s">{s}</Badge>
                </div>
              ))}
              <Button variant="ghost" size="s" iconLeft="folder-simple">Open full record</Button>
            </>
          ) : null}
          {panel === "chat" ? (
            <>
              {[["Marit Solheim", "I have the home readings written down if that helps.", "09:22"], ["You", "Perfect, read them out and I will add them to the note.", "09:23"]].map(([who, msg, t]) => (
                <div key={t} style={{ alignSelf: who === "You" ? "flex-end" : "flex-start", maxWidth: "82%" }}>
                  <div style={{ padding: "9px 12px", borderRadius: "var(--radius-card)", background: who === "You" ? "var(--surface-brand)" : "var(--surface-sunken)", color: who === "You" ? "#fff" : "var(--text-body)", fontSize: "13.5px", lineHeight: 1.5 }}>{msg}</div>
                  <p className="tabular" style={{ fontSize: "11px", color: "var(--text-faint)", marginTop: 3, textAlign: who === "You" ? "right" : "left" }}>{who}, {t}</p>
                </div>
              ))}
              <Input placeholder="Write a message" size="s" style={{ marginTop: "auto" }} />
            </>
          ) : null}
        </div>
      </aside>

      <Dialog open={confirmEnd} tone="danger" width={420} onClose={() => setConfirmEnd(false)}
        title="End the consultation?"
        description="The draft note stays open so you can sign it afterwards. Marit will be returned to her record."
        footer={<><Button variant="secondary" onClick={() => setConfirmEnd(false)}>Stay in call</Button><Button variant="danger" onClick={onEnd}>End consultation</Button></>} />
    </div>
  );
}

window.ConsultationScreen = ConsultationScreen;
