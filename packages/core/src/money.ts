export type Money = { amountMinor: number; currency: string };

export function formatGbp(amountMinor: number | null | undefined): string {
  if (amountMinor === null || amountMinor === undefined) return "N/A";
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amountMinor / 100);
}

export function ratio(numerator: number | null, denominator: number | null): number | null {
  if (numerator === null || denominator === null || denominator === 0) return null;
  return numerator / denominator;
}

export function pageRpm(confirmedDisplayMinor: number | null, eligiblePageviews: number | null): number | null {
  const rate = ratio(confirmedDisplayMinor, eligiblePageviews);
  if (rate === null) return null;
  return rate * 1000;
}
