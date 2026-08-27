const { Button, Card, Badge, Icon, Tag } = window.HaldenHealthDesignSystem_a48a34;

function HowItWorks() {
  return (
    <section style={{ padding: "72px 0", background: "var(--surface-page)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-display-m-size)", lineHeight: "var(--text-display-m-lh)", letterSpacing: "var(--text-display-m-track)", fontWeight: 600, color: "var(--teal-900)", maxWidth: "24ch" }}>
          Three things, no paperwork
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 20, marginTop: 32 }}>
          <article style={{ borderRadius: "var(--radius-card)", overflow: "hidden", border: "1px solid var(--border-subtle)", background: "var(--surface-card)", display: "flex", flexDirection: "column" }}>
            <img src="https://picsum.photos/seed/halden-book-slot/900/500" alt="Patient choosing an appointment time on a phone" style={{ width: "100%", height: 190, objectFit: "cover", filter: "saturate(.94)" }} />
            <div style={{ padding: "20px 22px 24px" }}>
              <h3 style={{ fontSize: "var(--text-title-m-size)", fontWeight: 600, color: "var(--text-strong)", letterSpacing: "var(--text-title-m-track)" }}>Book</h3>
              <p style={{ fontSize: "14.5px", lineHeight: 1.6, color: "var(--text-body)", marginTop: 8 }}>Pick video, phone or in person. Real availability from your own clinic, including evenings.</p>
            </div>
          </article>
          <article style={{ borderRadius: "var(--radius-card)", background: "var(--teal-700)", color: "#fff", padding: "24px 22px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <Icon name="video-camera" size={26} color="var(--teal-200)" />
            <div>
              <h3 style={{ fontSize: "var(--text-title-m-size)", fontWeight: 600, letterSpacing: "var(--text-title-m-track)" }}>Meet</h3>
              <p style={{ fontSize: "14.5px", lineHeight: 1.6, color: "rgb(255 255 255 / .82)", marginTop: 8 }}>Join from the browser. Nothing to install, and the clinician sees your record while you talk.</p>
            </div>
          </article>
          <article style={{ borderRadius: "var(--radius-card)", border: "1px solid var(--border-subtle)", background: "var(--surface-card)", padding: "24px 22px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18 }}>
            <div>
              <h3 style={{ fontSize: "var(--text-title-m-size)", fontWeight: 600, color: "var(--text-strong)", letterSpacing: "var(--text-title-m-track)" }}>Follow up</h3>
              <p style={{ fontSize: "14.5px", lineHeight: 1.6, color: "var(--text-body)", marginTop: 8 }}>Notes, results and prescriptions land in your record, usually the same day.</p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Tag icon="test-tube">Results</Tag><Tag icon="pill">Prescriptions</Tag><Tag icon="file-text">Letters</Tag>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function ForClinics() {
  return (
    <section style={{ padding: "72px 0", background: "var(--surface-card)", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1fr 1.15fr", gap: 56, alignItems: "center" }}>
        <div>
          <p style={{ fontSize: "var(--text-eyebrow-size)", letterSpacing: "var(--text-eyebrow-track)", textTransform: "uppercase", fontWeight: 600, color: "var(--text-faint)" }}>For clinics</p>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-display-m-size)", lineHeight: "var(--text-display-m-lh)", letterSpacing: "var(--text-display-m-track)", fontWeight: 600, color: "var(--teal-900)", marginTop: 10, maxWidth: "20ch" }}>
            One console for the whole clinic day
          </h2>
          <p style={{ fontSize: "var(--text-body-l-size)", lineHeight: 1.6, color: "var(--text-body)", maxWidth: "48ch", marginTop: 14 }}>
            Schedule, waiting room, record and notes in a single window. Clinicians sign off results without switching systems.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 24 }}>
            {["Waiting room shows who has arrived and who is late", "Notes, prescriptions and referrals from inside the call", "Results queue with reference ranges and one-tap sign-off"].map(t => (
              <div key={t} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <Icon name="check-circle" size={19} color="var(--teal-500)" style={{ marginTop: 1 }} />
                <span style={{ fontSize: "14.5px", color: "var(--text-body)" }}>{t}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 26 }}><Button size="l" variant="secondary" iconRight="arrow-right">Talk to our clinic team</Button></div>
        </div>
        <div style={{ borderRadius: "var(--radius-xl)", overflow: "hidden", border: "1px solid var(--border-default)", boxShadow: "var(--shadow-3)" }}>
          <img src="https://picsum.photos/seed/halden-clinic-console/1200/820" alt="Clinician working at a desk with two screens" style={{ width: "100%", height: 440, objectFit: "cover", filter: "saturate(.92)", display: "block" }} />
        </div>
      </div>
    </section>
  );
}

function SecurityBand() {
  return (
    <section style={{ background: "var(--teal-900)", color: "#fff", padding: "72px 0" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 64, alignItems: "start" }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-display-m-size)", lineHeight: "var(--text-display-m-lh)", letterSpacing: "var(--text-display-m-track)", fontWeight: 600, maxWidth: "22ch" }}>
            Your record stays yours
          </h2>
          <p style={{ fontSize: "var(--text-body-l-size)", lineHeight: 1.6, color: "rgb(255 255 255 / .78)", maxWidth: "46ch", marginTop: 14 }}>
            Consultations are encrypted end to end. You choose which clinician sees what, and every access is logged.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 28 }}>
            {[["lock-simple", "End to end encryption", "Video, chat and files"], ["shield-check", "ISO 27001", "Audited annually"], ["eye-slash", "No advertising", "Records are never sold"], ["clock-counter-clockwise", "Access log", "Every view, every export"]].map(([icon, t, m]) => (
              <div key={t} style={{ display: "flex", gap: 11 }}>
                <Icon name={icon} size={20} color="var(--teal-300)" style={{ marginTop: 2 }} />
                <div>
                  <p style={{ fontSize: "14.5px", fontWeight: 600 }}>{t}</p>
                  <p style={{ fontSize: "13px", color: "rgb(255 255 255 / .66)" }}>{m}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <figure style={{ margin: 0, padding: "28px 30px", background: "rgb(255 255 255 / .07)", border: "1px solid var(--border-inverse)", borderRadius: "var(--radius-xl)" }}>
          <blockquote style={{ margin: 0, fontSize: "20px", lineHeight: 1.5, letterSpacing: "-0.01em", color: "#fff" }}>
            "I saw my cardiologist from the kitchen table, and the note was in my record before lunch."
          </blockquote>
          <figcaption style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 22 }}>
            <img src="https://picsum.photos/seed/halden-quote-patient/120/120" alt="" style={{ width: 40, height: 40, borderRadius: "var(--radius-pill)", objectFit: "cover" }} />
            <div>
              <p style={{ fontSize: "14px", fontWeight: 600, color: "#fff" }}>Marit Solheim</p>
              <p style={{ fontSize: "13px", color: "rgb(255 255 255 / .66)" }}>Patient, Kalvebod Clinic</p>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section style={{ padding: "64px 0", background: "var(--teal-50)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 32, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "28px", lineHeight: 1.2, letterSpacing: "-0.016em", fontWeight: 600, color: "var(--teal-900)" }}>Ready when you are</h2>
          <p style={{ fontSize: "15.5px", color: "var(--text-body)", marginTop: 6 }}>Most patients get a video slot within a day.</p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <Button size="l" iconLeft="calendar-plus">Book a visit</Button>
          <Button size="l" variant="secondary">Find your clinic</Button>
        </div>
      </div>
    </section>
  );
}

Object.assign(window, { HowItWorks, ForClinics, SecurityBand, ClosingCta });
