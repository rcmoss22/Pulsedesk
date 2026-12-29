export const SCORING_VERSION = "score-v1";

export type ScoreFeatures = {
  velocity: number | null;
  acceleration: number | null;
  engagement: number | null;
  breadth: number | null;
  freshness: number | null;
};

export type ScoreInput = ScoreFeatures & {
  comparableSnapshots: number;
  baselinePeerObservations: number;
  suspiciousBurst: boolean;
  independentOrigins: number;
  riskAcceptable: boolean;
};

export type ScoreResult = {
  score: number | null;
  scoringVersion: string;
  missing: string[];
  exploratory: boolean;
  suppressDraft: boolean;
  draftEligible: boolean;
  rationale: string;
};

const WEIGHTS: Array<[keyof ScoreFeatures, number]> = [
  ["velocity", 0.35],
  ["acceleration", 0.2],
  ["engagement", 0.15],
  ["breadth", 0.15],
  ["freshness", 0.15],
];

export function breadthFromFamilies(independentFamilies: number): number {
  return Math.min(100, 25 * independentFamilies);
}

export function freshnessFromMinutes(minutesSinceLatestNewEvidence: number): number {
  return 100 * 2 ** (-minutesSinceLatestNewEvidence / 120);
}

export function percentileRank(value: number, peers: number[]): number | null {
  if (peers.length === 0) return null;
  const below = peers.filter((peer) => peer < value).length;
  const equal = peers.filter((peer) => peer === value).length;
  return Math.round(((below + 0.5 * equal) / peers.length) * 1000) / 10;
}

export function rateFromCumulative(previous: number | null, current: number | null): number | null {
  if (previous === null || current === null) return null;
  if (current < previous) return null;
  return current - previous;
}

export function scoreTopic(input: ScoreInput): ScoreResult {
  const missing: string[] = [];
  let weighted = 0;
  let weightSum = 0;
  for (const [key, weight] of WEIGHTS) {
    const value = input[key];
    if (value === null || Number.isNaN(value)) {
      missing.push(key);
      continue;
    }
    weighted += value * weight;
    weightSum += weight;
  }

  const exploratory = input.comparableSnapshots < 2 || input.baselinePeerObservations < 30;
  const suppressDraft =
    input.velocity === null || input.baselinePeerObservations < 30 || input.comparableSnapshots < 2;

  if (weightSum === 0) {
    return {
      score: null,
      scoringVersion: SCORING_VERSION,
      missing,
      exploratory: true,
      suppressDraft: true,
      draftEligible: false,
      rationale: "No comparable score features were available.",
    };
  }

  let score = weighted / weightSum;
  if (input.suspiciousBurst) score -= 20;
  score = Math.min(100, Math.max(0, Math.round(score * 10) / 10));

  const draftEligible =
    !suppressDraft &&
    score >= 75 &&
    input.independentOrigins >= 2 &&
    input.riskAcceptable &&
    !input.suspiciousBurst;

  const rationale = [
    `Score ${score.toFixed(1)} using ${SCORING_VERSION}.`,
    missing.length ? `Missing features: ${missing.join(", ")}.` : "All score features were present.",
    exploratory ? "Marked exploratory because the baseline or snapshot history is thin." : "Baseline coverage is sufficient.",
    suppressDraft ? "Automatic drafting is suppressed." : "Automatic drafting is not suppressed by missingness.",
    input.suspiciousBurst ? "Deducted 20 points for a suspicious repetitive burst." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    score,
    scoringVersion: SCORING_VERSION,
    missing,
    exploratory,
    suppressDraft,
    draftEligible,
    rationale,
  };
}
