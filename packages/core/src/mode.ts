export type RuntimeMode = {
  demoMode: boolean;
  nodeEnv: string;
  paidCallsEnabled: boolean;
};

export function assertProductionSafe(input: {
  demoMode: boolean;
  nodeEnv: string;
  usingDemoCredentials: boolean;
  usingFixtures: boolean;
  unsignedCallback: boolean;
}): void {
  if (input.nodeEnv === "production" && (input.demoMode || input.usingDemoCredentials || input.usingFixtures || input.unsignedCallback)) {
    throw new Error("Production refuses demo credentials, fixture data and unsigned callbacks.");
  }
}

export function capabilityMessage(name: string, configured: boolean, demoMode: boolean): string | null {
  if (configured) return null;
  if (demoMode) return `${name} is simulated in demo mode and is not a live integration.`;
  return `${name} is disabled because its configuration is missing. Live mode does not substitute simulated data.`;
}
