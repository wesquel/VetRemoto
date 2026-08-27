const { Button, Card, Badge, Toast, Icon, IconButton, Tag } = window.HaldenHealthDesignSystem_a48a34;

function HomeScreen({ onJoin, onBook, onRecords }) {
  return (
    <>
      <AppHeader
        subtitle="Good morning"
        title="Marit"
        right={<div style={{ display: "flex", alignItems: "center", gap: 6 }}><IconButton icon="bell" label="Notifications" /><Avatar seed="halden-marit" name="Marit Solheim" /></div>}
      />
      <ScrollArea>
        <Card tone="brand" padding="loose"
          title="Tuesday 14 May, 09:20"
          subtitle="Dr Ilse Vermeer, Cardiology"
          action={<Badge tone="live" dot>Starting soon</Badge>}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 2 }}>
            <Avatar seed="halden-vermeer" size={44} name="Dr Ilse Vermeer" />
            <p style={{ fontSize: "13.5px", color: "var(--text-body)", flex: 1 }}>Video consultation, 20 minutes. You can join up to 10 minutes early.</p>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <Button size="m" iconLeft="video-camera" onClick={onJoin} style={{ flex: 1 }}>Join consultation</Button>
            <Button size="m" variant="secondary">Reschedule</Button>
          </div>
        </Card>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {[["calendar-plus", "Book a visit", onBook], ["chat-circle-text", "Message care team", null], ["pill", "Prescriptions", null]].map(([icon, label, fn]) => (
            <button key={label} type="button" onClick={fn || undefined}
              style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, padding: "14px 12px", minHeight: 92, background: "var(--surface-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-card)", boxShadow: "var(--shadow-1)", cursor: "pointer", textAlign: "left" }}>
              <Icon name={icon} size={20} color="var(--text-brand)" />
              <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-strong)", lineHeight: 1.3 }}>{label}</span>
            </button>
          ))}
        </div>

        <Toast inline tone="warning" title="One result needs your attention"
          message="Vitamin D was below the reference range on 2 May."
          action={<Button variant="ghost" size="s" onClick={onRecords}>Open result</Button>} />

        <SectionLabel action={<a href="#" onClick={e => { e.preventDefault(); onRecords(); }} style={{ fontSize: "13.5px" }}>See all</a>}>Recent activity</SectionLabel>
        <Card padding="none">
          {[
            { icon: "test-tube", title: "Full blood count", meta: "Reported 3 May, Kalvebod Laboratory", badge: ["confirmed", "Normal"] },
            { icon: "file-text", title: "Cardiology letter", meta: "Dr Vermeer, 28 April", badge: ["neutral", "Read"] },
            { icon: "pill", title: "Ramipril 5mg renewed", meta: "Collected 21 April, Apotek Nord", badge: ["neutral", "Active"] }
          ].map((r, i) => (
            <div key={r.title} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderTop: i ? "1px solid var(--border-subtle)" : "none" }}>
              <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: "var(--radius-pill)", background: "var(--surface-sunken)", color: "var(--text-brand)", flex: "none" }}><Icon name={r.icon} size={18} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{r.title}</p>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{r.meta}</p>
              </div>
              <Badge tone={r.badge[0]} size="s">{r.badge[1]}</Badge>
            </div>
          ))}
        </Card>

        <SectionLabel>Your care team</SectionLabel>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Tag icon="stethoscope">Dr Ilse Vermeer, Cardiology</Tag>
          <Tag icon="stethoscope">Dr Tobias Krogh, General practice</Tag>
          <Tag icon="first-aid">Penicillin allergy</Tag>
        </div>
      </ScrollArea>
    </>
  );
}

window.HomeScreen = HomeScreen;
