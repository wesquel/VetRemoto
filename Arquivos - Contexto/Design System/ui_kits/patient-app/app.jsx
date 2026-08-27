const { Toast } = window.HaldenHealthDesignSystem_a48a34;

function PatientApp() {
  const [tab, setTab] = React.useState("home");
  const [view, setView] = React.useState("home");
  const [confirmation, setConfirmation] = React.useState(null);

  const go = t => { setTab(t); setView(t); };

  return (
    <PhoneFrame>
      {view === "consult" ? (
        <ConsultScreen onLeave={() => { setView("home"); setTab("home"); }} />
      ) : (
        <>
          <StatusBar />
          {view === "home" ? <HomeScreen onJoin={() => setView("consult")} onBook={() => go("book")} onRecords={() => go("records")} /> : null}
          {view === "book" ? <BookingScreen onConfirm={d => { setConfirmation(d); go("home"); }} /> : null}
          {view === "records" ? <RecordsScreen /> : null}
          {view === "account" ? <AccountScreen /> : null}
          <BottomNav tab={tab} onTab={go} />
        </>
      )}
      {confirmation ? (
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 90, zIndex: 20 }}>
          <Toast tone="success" title="Appointment booked"
            message={`${confirmation.day}, ${confirmation.time} with Dr Tobias Krogh.`}
            onDismiss={() => setConfirmation(null)} style={{ maxWidth: "none" }} />
        </div>
      ) : null}
    </PhoneFrame>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<PatientApp />);
