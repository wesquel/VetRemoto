function MarketingSite() {
  return (
    <div style={{ width: 1440, background: "var(--surface-page)", border: "1px solid var(--border-default)", borderRadius: "var(--radius-xl)", overflow: "hidden", boxShadow: "var(--shadow-4)" }}>
      <SiteNav />
      <Hero />
      <HowItWorks />
      <ForClinics />
      <SecurityBand />
      <ClosingCta />
      <SiteFooter />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<MarketingSite />);
