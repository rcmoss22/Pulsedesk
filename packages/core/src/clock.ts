export const DEMO_NOW = new Date("2026-12-29T12:00:00.000Z");

export function nowUtc(demoMode: boolean, fixedIso?: string): Date {
  if (demoMode) return new Date(fixedIso ?? DEMO_NOW.toISOString());
  return new Date();
}

export function formatLondon(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
