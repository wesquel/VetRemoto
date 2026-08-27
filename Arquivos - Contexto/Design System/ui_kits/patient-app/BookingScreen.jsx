const { Button, Card, Badge, Radio, Select, Input, Icon, Tag } = window.HaldenHealthDesignSystem_a48a34;

const bookingDays = [
  { key: "mon", d: "Mon", n: "13", slots: 2 },
  { key: "tue", d: "Tue", n: "14", slots: 5 },
  { key: "wed", d: "Wed", n: "15", slots: 0 },
  { key: "thu", d: "Thu", n: "16", slots: 4 },
  { key: "fri", d: "Fri", n: "17", slots: 1 }
];
const bookingTimes = ["08:40", "09:20", "10:00", "11:20", "13:40", "16:00"];

function BookingScreen({ onConfirm }) {
  const [channel, setChannel] = React.useState("video");
  const [spec, setSpec] = React.useState("gp");
  const [day, setDay] = React.useState("tue");
  const [time, setTime] = React.useState("09:20");
  const [reason, setReason] = React.useState("");
  const dayLabel = bookingDays.find(d => d.key === day);
  return (
    <>
      <AppHeader title="Book a visit" subtitle="Step 1 of 2" />
      <ScrollArea>
        <Radio name="channel" label="How would you like to be seen?" value={channel} onChange={setChannel}
          options={[
            { value: "video", label: "Video consultation", description: "12 to 20 minutes, from home." },
            { value: "phone", label: "Phone call", description: "Best for follow-ups and results." },
            { value: "clinic", label: "In person", description: "Kalvebod Clinic, next slot Thursday." }
          ]} />

        <Select label="Speciality" value={spec} onChange={e => setSpec(e.target.value)}
          hint="No referral needed for general practice."
          options={[{ value: "gp", label: "General practice" }, { value: "cardio", label: "Cardiology" }, { value: "derm", label: "Dermatology" }, { value: "physio", label: "Physiotherapy" }]} />

        <div>
          <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-strong)", marginBottom: 8 }}>May 2026</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8 }}>
            {bookingDays.map(d => {
              const on = day === d.key, off = d.slots === 0;
              return (
                <button key={d.key} type="button" disabled={off} onClick={() => setDay(d.key)}
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "10px 0 8px", minHeight: 68,
                    background: on ? "var(--action-primary)" : off ? "var(--surface-sunken)" : "var(--surface-card)",
                    color: on ? "#fff" : off ? "var(--action-disabled-text)" : "var(--text-strong)",
                    border: `1px solid ${on ? "var(--action-primary)" : "var(--border-default)"}`,
                    borderRadius: "var(--radius-control)", cursor: off ? "not-allowed" : "pointer" }}>
                  <span style={{ fontSize: "11.5px", opacity: .8 }}>{d.d}</span>
                  <span className="tabular" style={{ fontSize: "17px", fontWeight: 600 }}>{d.n}</span>
                  <span style={{ fontSize: "10.5px", opacity: .85 }}>{off ? "full" : `${d.slots} free`}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-strong)", marginBottom: 8 }}>Available times</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
            {bookingTimes.map(t => {
              const on = time === t;
              return (
                <button key={t} type="button" onClick={() => setTime(t)} className="tabular"
                  style={{ minHeight: 44, fontFamily: "var(--font-mono)", fontSize: "14px", fontWeight: 500,
                    background: on ? "var(--surface-brand-subtle)" : "var(--surface-card)",
                    color: on ? "var(--text-brand)" : "var(--text-body)",
                    border: `1px solid ${on ? "var(--border-brand)" : "var(--border-default)"}`,
                    borderRadius: "var(--radius-control)", cursor: "pointer" }}>{t}</button>
              );
            })}
          </div>
        </div>

        <Input label="Reason for visit" multiline rows={3} value={reason} onChange={e => setReason(e.target.value)}
          placeholder="Persistent cough for two weeks" hint="Shared with your clinician before the call." />
      </ScrollArea>
      <div style={{ padding: "12px 20px 16px", borderTop: "1px solid var(--border-subtle)", background: "var(--surface-card)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>
            {channel === "video" ? "Video" : channel === "phone" ? "Phone" : "In person"}, {dayLabel.d} {dayLabel.n} May
          </span>
          <span className="tabular" style={{ fontFamily: "var(--font-mono)", fontSize: "14px", color: "var(--text-strong)" }}>{time}</span>
        </div>
        <Button size="l" fullWidth iconLeft="check" onClick={() => onConfirm({ day: `${dayLabel.d} ${dayLabel.n} May`, time })}>Confirm booking</Button>
      </div>
    </>
  );
}

window.BookingScreen = BookingScreen;
