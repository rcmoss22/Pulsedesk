import { describe, expect, it } from "vitest";
import { discoverYoutube, fakeResearch, parseFeed } from "../src/index";

const rss = `<?xml version="1.0"?>
<rss><channel>
<item>
<title>Label note</title>
<link>https://notes.example/usb-c</link>
<guid>https://notes.example/usb-c</guid>
<pubDate>Tue, 29 Dec 2026 09:00:00 GMT</pubDate>
<description>Permitted excerpt about a wattage range.</description>
</item>
</channel></rss>`;

describe("connectors", () => {
  it("parses a recorded RSS fixture", () => {
    const items = parseFeed(rss);
    expect(items).toHaveLength(1);
    expect(items[0]?.canonicalUrl).toBe("https://notes.example/usb-c");
  });

  it("does not call YouTube without a key", async () => {
    const result = await discoverYoutube("usb-c", undefined, true);
    expect(result.data).toBeNull();
    expect(result.setupMessage).toMatch(/not live/);
  });

  it("keeps fake research inside supplied evidence ids", () => {
    const research = fakeResearch(["ev-usb-1"]);
    expect(research.claims[0]?.evidenceIds).toEqual(["ev-usb-1"]);
  });
});
