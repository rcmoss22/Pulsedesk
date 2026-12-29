export function demoMode(): boolean {
  return process.env.DEMO_MODE !== "false";
}

export function appOrigin(): string {
  return process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
}
