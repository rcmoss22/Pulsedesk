export function SimulationBanner() {
  if (process.env.DEMO_MODE === "false") return null;
  return (
    <div className="banner" role="status">
      SIMULATION — local demo data, fixture reporting and no live revenue.
    </div>
  );
}
