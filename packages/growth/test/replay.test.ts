import { describe, expect, it } from "vitest";
import { replaySection16, socialPackage } from "../src/index";

describe("growth replay", () => {
  it("replays the section 16 fixture without claiming significance", () => {
    const first = replaySection16();
    const second = replaySection16();
    expect(first.totalContributionMinor).toBe(700);
    expect(second.totalContributionMinor).toBe(700);
    expect(first.significant).toBe(false);
    expect(first.direct.siteVisits).toBe(0);
  });

  it("builds a tagged watch URL", () => {
    const pack = socialPackage("https://pulsedesk.local");
    expect(pack.destination).toContain("/watch/usb-c-wattage-label?");
    expect(pack.destination).toContain("utm_source=youtube");
  });
});
