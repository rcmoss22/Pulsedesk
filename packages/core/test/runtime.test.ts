import { describe, expect, it } from "vitest";
import { validateRuntimeEnv } from "../src/runtime";

describe("runtime env", () => {
  it("accepts local demo defaults", () => {
    const result = validateRuntimeEnv({
      DATABASE_URL: "postgresql://pulsedesk:pulsedesk-local@127.0.0.1:5432/pulsedesk",
      DEMO_MODE: "true",
      PULSEDESK_MODE: "local_demo",
    });
    expect(result.errors).toEqual([]);
  });

  it("refuses placeholder secrets outside local demo", () => {
    const result = validateRuntimeEnv({
      DATABASE_URL: "postgresql://example",
      REDIS_URL: "redis://127.0.0.1:6379",
      DEMO_MODE: "false",
      PULSEDESK_MODE: "private_staging",
      SESSION_SECRET: "replace-with-a-long-local-demo-secret",
      APP_ORIGIN: "https://staging.example",
      S3_ENDPOINT: "https://example.r2.cloudflarestorage.com",
      S3_BUCKET: "pulsedesk",
      S3_ACCESS_KEY: "key",
      S3_SECRET_KEY: "secret",
    });
    expect(result.errors.join(" ")).toMatch(/SESSION_SECRET/);
  });
});
