function ClinicianConsole() {
  const [view, setView] = React.useState("schedule");
  const [patient, setPatient] = React.useState({ patient: "Marit Solheim", seed: "halden-marit", reason: "Vitamin D result and ramipril review" });

  const openPatient = p => { setPatient(p); setView("patient"); };

  return (
    <div style={{ display: "flex", width: 1440, height: 900, background: "var(--surface-page)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-xl)", overflow: "hidden", boxShadow: "var(--shadow-4)" }}>
      <Sidebar view={view === "patient" || view === "consult" ? "schedule" : view} onView={setView} />
      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {view === "schedule" ? <ScheduleScreen onOpenPatient={openPatient} onStartConsult={() => setView("consult")} /> : null}
        {view === "patient" ? <PatientScreen patient={patient} onBack={() => setView("schedule")} onStartConsult={() => setView("consult")} /> : null}
        {view === "consult" ? <ConsultationScreen onEnd={() => setView("patient")} /> : null}
        {view === "results" ? <ResultsScreen onOpenPatient={openPatient} /> : null}
        {view === "patients" || view === "messages" || view === "letters" ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: "var(--text-muted)" }}>
            <DS.Icon name="squares-four" size={26} color="var(--text-faint)" />
            <p style={{ fontSize: "15px" }}>Not part of this kit yet.</p>
            <p style={{ fontSize: "13.5px", maxWidth: "40ch", textAlign: "center" }}>No source design was provided for patients, messages or letters, so the screen is intentionally blank rather than invented.</p>
          </div>
        ) : null}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<ClinicianConsole />);
