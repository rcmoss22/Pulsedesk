export function demoMode(): boolean {
  const mode = process.env.PULSEDESK_MODE ?? (process.env.DEMO_MODE === "false" ? "private_staging" : "local_demo");
  return mode === "local_demo" && process.env.DEMO_MODE !== "false";
}

export function appOrigin(): string {
  return process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
}

export function cookieSecure(): boolean {
  return appOrigin().startsWith("https://");
}
