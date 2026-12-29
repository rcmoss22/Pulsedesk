import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { probeMedia, renderVertical, wrapCaption } from "../src/index";

describe("vertical render", () => {
  it("rejects caption overflow", () => {
    expect(() => wrapCaption("supercalifragilisticexpialidociousword")).toThrow(/overflow/);
  });

  it("renders and decodes a real H.264 1080x1920 MP4", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "pulsedesk-media-"));
    const rendered = await renderVertical(
      {
        slug: "usb-c-wattage",
        commercial: false,
        scenes: [
          { durationSec: 4, text: "USB-C labels now show a wattage range" },
          { durationSec: 4, text: "Check the charger and the cable together" },
        ],
      },
      dir,
    );
    const probe = await probeMedia(rendered.mp4);
    expect(probe.codec_name).toBe("h264");
    expect(probe.width).toBe(1080);
    expect(probe.height).toBe(1920);
    expect(probe.duration).toBeGreaterThan(7);
  }, 120000);
});
