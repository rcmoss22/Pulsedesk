import { describe, expect, it } from "vitest";
import { isJobName, JOB_NAMES } from "../src/jobs";

describe("worker jobs", () => {
  it("lists every required autonomous job", () => {
    expect(JOB_NAMES).toContain("trend.discover");
    expect(JOB_NAMES).toContain("publish.external");
    expect(JOB_NAMES).toContain("content.refresh");
    expect(JOB_NAMES).toHaveLength(18);
  });

  it("rejects unknown job names", () => {
    expect(isJobName("not-a-job")).toBe(false);
  });
});
