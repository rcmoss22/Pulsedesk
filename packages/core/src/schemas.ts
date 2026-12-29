import { z } from "zod";

export const eventSchema = z.object({
  eventId: z.string().min(8).max(80),
  kind: z.enum(["start", "quartile", "complete", "outbound"]),
  creative: z.string().uuid().optional(),
  channel: z.string().max(40).optional(),
  consentState: z.enum(["unknown", "rejected", "analytics", "advertising"]),
  anonymousCampaignCode: z.string().regex(/^[a-z0-9_]{1,40}$/).optional(),
});

export const researcherSchema = z.object({
  summary: z.string(),
  claims: z.array(z.object({
    text: z.string(),
    evidenceIds: z.array(z.string()),
    confidence: z.number(),
    conflicts: z.array(z.string()),
  })),
  unknowns: z.array(z.string()),
  riskFlags: z.array(z.string()),
});

export const editorSchema = z.object({
  headline: z.string(),
  hook: z.string(),
  scenes: z.array(z.object({
    durationMs: z.number(),
    narration: z.string(),
    onScreenText: z.string(),
    visualBrief: z.string(),
    claimIds: z.array(z.string()),
  })),
  caption: z.string(),
  transcript: z.string(),
  ctaType: z.string(),
  disclosure: z.string(),
  sourceIds: z.array(z.string()),
});

export function assertKnownEvidence(claimEvidenceIds: string[], known: Set<string>): void {
  for (const id of claimEvidenceIds) {
    if (!known.has(id)) throw new Error(`Fabricated evidence ID: ${id}`);
  }
}
