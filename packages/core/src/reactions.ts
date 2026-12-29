export type Stance = "supportive" | "critical" | "mixed" | "question" | "unclear";

export type ReactionSample = { id: string; text: string };

export function normaliseReaction(text: string): string {
  return text.toLowerCase().replace(/https?:\/\/\S+/g, "").replace(/@\w+/g, "").replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

export function dedupeReactions(samples: ReactionSample[]): ReactionSample[] {
  const seen = new Set<string>();
  const kept: ReactionSample[] = [];
  for (const sample of samples) {
    const key = normaliseReaction(sample.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    kept.push({ id: sample.id, text: sample.text.replace(/@\w+/g, "").trim() });
  }
  return kept;
}

export function classifyStance(text: string): Stance {
  const value = normaliseReaction(text);
  if (!value) return "unclear";
  if (value.includes("?") || value.startsWith("how ") || value.startsWith("why ") || value.startsWith("what ")) return "question";
  const critical = /(broken|unsafe|scam|wrong|avoid|overheat|recall)/.test(value);
  const supportive = /(useful|clear|works|helpful|good guide)/.test(value);
  if (critical && supportive) return "mixed";
  if (critical) return "critical";
  if (supportive) return "supportive";
  if (/(yeah right|sure it is|great another)/.test(value)) return "unclear";
  return "unclear";
}

export function reactionAlert(previousCriticalShare: number, latestCriticalShare: number, previousN: number, latestN: number): {
  insufficient: boolean;
  alert: boolean;
} {
  if (previousN < 30 || latestN < 30) return { insufficient: true, alert: false };
  return { insufficient: false, alert: latestCriticalShare - previousCriticalShare >= 0.2 };
}
