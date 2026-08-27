const { Toast, Card, Button, Switch, Icon, IconButton, Tag } = window.HaldenHealthDesignSystem_a48a34;

function AccountScreen() {
  return (
    <>
      <AppHeader title="Account" subtitle="Marit Solheim" right={<Avatar seed="halden-marit" name="Marit Solheim" />} />
      <ScrollArea>
        <Card padding="none">
          {[["identification-card", "Personal details", "Born 12 March 1979"], ["credit-card", "Payments and insurance", "Nord Forsikring, policy 44-2018"], ["map-pin", "Registered clinic", "Kalvebod Clinic, Copenhagen"]].map(([icon, t, m], i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", borderTop: i ? "1px solid var(--border-subtle)" : "none" }}>
              <Icon name={icon} size={19} color="var(--text-brand)" />
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-strong)" }}>{t}</p>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>{m}</p>
              </div>
              <Icon name="caret-right" size={16} color="var(--text-faint)" />
            </div>
          ))}
        </Card>
        <Card title="Notifications">
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 4 }}>
            <Switch checked label="Appointment reminders by SMS" description="24 hours and 1 hour before your visit." />
            <Switch checked label="New results" description="As soon as a clinician has reviewed them." />
            <Switch label="Health tips and campaigns" />
          </div>
        </Card>
        <Toast inline tone="info" title="Two-step sign-in is on" message="You confirm each sign-in with the code sent to your phone." />
        <Button variant="secondary" iconLeft="sign-out" fullWidth>Sign out</Button>
      </ScrollArea>
    </>
  );
}

window.AccountScreen = AccountScreen;
