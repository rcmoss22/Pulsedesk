import { describe, expect, it } from "vitest";
import { assertAuthorisedFeedUrl } from "../src/index";
import { loadRecordedResearch, loadRecordedRss, loadRecordedYoutube } from "../src/recorded";

describe("recorded fixtures", () => {
  it("loads the recorded RSS fixture", async () => {
    const feed = await loadRecordedRss();
    expect(feed.simulated).toBe(true);
    expect(feed.items[0]?.title).toMatch(/USB-C/);
  });

  it("loads the recorded YouTube fixture", async () => {
    const feed = await loadRecordedYoutube();
    expect(feed.items[0]?.canonicalUrl).toContain("fixtureVideo1");
  });

  it("loads the recorded research fixture", async () => {
    const research = await loadRecordedResearch();
    expect(research.output.claims[0]?.evidenceIds).toEqual(["fixture-usb-1"]);
  });

  it("rejects private feed hosts", () => {
    expect(() => assertAuthorisedFeedUrl("https://127.0.0.1/feed.xml")).toThrow(/not allowed|Private/);
  });
});
