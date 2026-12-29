export const OPERATING_MODES = [
  "local_demo",
  "private_staging",
  "live_monitoring",
  "supervised_production",
] as const;

export type OperatingMode = (typeof OPERATING_MODES)[number];

const PLACEHOLDER_SECRETS = new Set([
  "",
  "replace-with-a-long-local-demo-secret",
  "replace-with-a-long-random-local-secret",
  "changeme",
]);

const DEMO_PASSWORDS = new Set(["demo-owner-local", "demo-editor-local", "demo-analyst-local"]);

export function operatingMode(env: NodeJS.ProcessEnv = process.env): OperatingMode {
  const raw = env.PULSEDESK_MODE ?? (env.DEMO_MODE === "false" ? "private_staging" : "local_demo");
  if ((OPERATING_MODES as readonly string[]).includes(raw)) return raw as OperatingMode;
  throw new Error(`Unknown PULSEDESK_MODE: ${raw}`);
}

export function isLocalDemo(env: NodeJS.ProcessEnv = process.env): boolean {
  return operatingMode(env) === "local_demo" && env.DEMO_MODE !== "false";
}

export function validateRuntimeEnv(env: NodeJS.ProcessEnv = process.env): { mode: OperatingMode; errors: string[] } {
  const errors: string[] = [];
  let mode: OperatingMode = "local_demo";
  try {
    mode = operatingMode(env);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Invalid operating mode");
  }

  if (!env.DATABASE_URL) errors.push("DATABASE_URL is required.");
  if (!env.REDIS_URL && mode !== "local_demo") errors.push("REDIS_URL is required outside local demo.");

  if (mode !== "local_demo") {
    if (env.DEMO_MODE !== "false") errors.push("DEMO_MODE must be false outside local demo.");
    if (!env.SESSION_SECRET || PLACEHOLDER_SECRETS.has(env.SESSION_SECRET) || env.SESSION_SECRET.length < 32) {
      errors.push("SESSION_SECRET must be a non-placeholder value of at least 32 characters.");
    }
    if (env.DEMO_OWNER_PASSWORD && DEMO_PASSWORDS.has(env.DEMO_OWNER_PASSWORD)) {
      errors.push("Demo account passwords are refused outside local demo.");
    }
    if (!env.APP_ORIGIN?.startsWith("https://")) errors.push("APP_ORIGIN must be an https origin outside local demo.");
    if (!env.S3_ENDPOINT || !env.S3_BUCKET || !env.S3_ACCESS_KEY || !env.S3_SECRET_KEY) {
      errors.push("S3-compatible storage settings are required outside local demo.");
    }
  }

  if (env.PAID_CALLS_ENABLED === "true" && (!env.DAILY_BUDGET_GBP || Number(env.DAILY_BUDGET_GBP) <= 0)) {
    errors.push("Paid calls require DAILY_BUDGET_GBP greater than zero.");
  }

  return { mode, errors };
}

export function assertRuntimeEnv(env: NodeJS.ProcessEnv = process.env): OperatingMode {
  const result = validateRuntimeEnv(env);
  if (result.errors.length > 0) {
    throw new Error(`Environment validation failed: ${result.errors.join(" ")}`);
  }
  return result.mode;
}

export function externalPublishingAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.EXTERNAL_POSTING_ENABLED === "true" && operatingMode(env) === "supervised_production";
}
