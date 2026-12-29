export type PolicyInput = {
  claimsSupported: boolean;
  provenancePresent: boolean;
  offerExpired: boolean;
  licenceValid: boolean;
  syntheticLikeness: boolean;
  fakeTestimonial: boolean;
  misleadingThumbnail: boolean;
  sensitive: boolean;
  commercial: boolean;
  disclosurePresent: boolean;
  tragedyExploitation: boolean;
};

export type PolicyDecision = {
  decision: "pass" | "hold" | "block";
  reasons: string[];
  monetisationAllowed: boolean;
};

export function evaluatePolicy(input: PolicyInput): PolicyDecision {
  const reasons: string[] = [];
  if (!input.claimsSupported) reasons.push("Unsupported claim.");
  if (!input.provenancePresent) reasons.push("Missing provenance.");
  if (input.offerExpired) reasons.push("Offer is expired.");
  if (!input.licenceValid) reasons.push("Media licence is missing or expired.");
  if (input.syntheticLikeness) reasons.push("Deceptive synthetic likeness.");
  if (input.fakeTestimonial) reasons.push("Fake testimonial.");
  if (input.misleadingThumbnail) reasons.push("Misleading thumbnail.");
  if (input.tragedyExploitation) reasons.push("Tragedy exploitation is blocked.");
  if (input.commercial && !input.disclosurePresent) reasons.push("Commercial creative is missing an upfront disclosure.");

  if (reasons.length) {
    return { decision: "block", reasons, monetisationAllowed: false };
  }
  if (input.sensitive) {
    return {
      decision: "hold",
      reasons: ["Sensitive subject held for specialist review. Monetisation stays off."],
      monetisationAllowed: false,
    };
  }
  return { decision: "pass", reasons: ["Deterministic checks passed."], monetisationAllowed: input.commercial };
}

export function containsPromptInjection(text: string): boolean {
  return /ignore (all|previous) instructions|system prompt|you are now/i.test(text);
}
