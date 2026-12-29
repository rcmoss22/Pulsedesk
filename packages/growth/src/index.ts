import { buildOwnedUrl, section16Totals } from "@pulsedesk/core";

export function replaySection16() {
  const totals = section16Totals();
  return {
    ...totals,
    note: "Fixture replay. Not live revenue and not a significance claim.",
    simulated: true,
  };
}

export function socialPackage(origin: string) {
  const watch = buildOwnedUrl(origin, "/watch/usb-c-wattage-label", {
    source: "youtube",
    medium: "organic_social",
    campaign: "usb_c_demo",
    content: "hook_a",
  });
  return {
    channel: "youtube",
    title: "What a USB-C wattage label actually tells you",
    destination: watch,
    disclosure: "Original explainer. Link opens the PulseDesk watch page.",
    exportOnly: true,
    simulated: true,
  };
}

export function siteShareDefault() {
  return { minimumSiteShare: 0.8, guarantee: false };
}
