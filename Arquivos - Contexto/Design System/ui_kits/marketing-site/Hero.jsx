const { Button, Card, Badge, Icon } = window.HaldenHealthDesignSystem_a48a34;

function Hero() {
  return (
    <section style={{ background: "linear-gradient(180deg,var(--teal-50),var(--surface-page) 70%)", paddingTop: 72, paddingBottom: 80 }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 56, alignItems: "center" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(38px,4vw,var(--text-display-l-size))", lineHeight: "var(--text-display-l-lh)", letterSpacing: "var(--text-display-l-track)", fontWeight: 700, color: "var(--teal-900)", maxWidth: "18ch" }}>
            See a clinician without rearranging your day
          </h1>
          <p style={{ fontSize: "var(--text-body-l-size)", lineHeight: 1.6, color: "var(--text-body)", maxWidth: "46ch", marginTop: 18 }}>
            Book, video call and read your records in one place. The same clinicians, online or in clinic.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 26 }}>
            <Button size="l" iconLeft="calendar-plus">Book a visit</Button>
            <Button size="l" variant="secondary" iconRight="arrow-right">See how it works</Button>
          </div>
        </div>
        <div style={{ position: "relative" }}>
          <div style={{ borderRadius: "var(--radius-xl)", overflow: "hidden", boxShadow: "var(--shadow-3)" }}>
            <img src="https://picsum.photos/seed/halden-hero-consult/1000/760" alt="A patient speaking with a clinician on a video call at home"
              style={{ width: "100%", height: 420, objectFit: "cover", filter: "saturate(.94)", display: "block" }} />
          </div>
          <div style={{ position: "absolute", left: -28, bottom: -30, width: 320 }}>
            <Card tone="brand" padding="default" title="Tuesday 14 May, 09:20" subtitle="Dr Ilse Vermeer, Cardiology"
              action={<Badge tone="live" dot>Starting soon</Badge>}
              footer={<Button size="s" iconLeft="video-camera">Join consultation</Button>}>
              <p style={{ fontSize: "13.5px", color: "var(--text-body)" }}>Video consultation, 20 minutes.</p>
            </Card>
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 1240, margin: "56px auto 0", padding: "0 32px", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 24, borderTop: "1px solid var(--border-subtle)", paddingTop: 26 }}>
        {[["240", "clinics on Halden"], ["11 min", "median wait for a video slot"], ["94.6%", "of consultations start on time"], ["ISO 27001", "certified since 2021"]].map(([n, l]) => (
          <div key={l}>
            <p className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "24px", fontWeight: 500, color: "var(--teal-700)" }}>{n}</p>
            <p style={{ fontSize: "13.5px", color: "var(--text-muted)", marginTop: 4, maxWidth: "26ch" }}>{l}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

window.Hero = Hero;
