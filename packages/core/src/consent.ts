export const CONSENT_VERSION = "consent-v1";

export type ConsentState = {
  version: string;
  necessary: true;
  analytics: boolean;
  advertising: boolean;
  decided: boolean;
};

export const DEFAULT_CONSENT: ConsentState = {
  version: CONSENT_VERSION,
  necessary: true,
  analytics: false,
  advertising: false,
  decided: false,
};

export function mayLoadOptional(consent: ConsentState, purpose: "analytics" | "advertising"): boolean {
  if (!consent.decided) return false;
  return consent[purpose] === true;
}

export function parseConsentCookie(raw: string | undefined): ConsentState {
  if (!raw) return { ...DEFAULT_CONSENT };
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed.version !== CONSENT_VERSION) return { ...DEFAULT_CONSENT };
    return {
      version: CONSENT_VERSION,
      necessary: true,
      analytics: parsed.analytics === true,
      advertising: parsed.advertising === true,
      decided: parsed.decided === true,
    };
  } catch {
    return { ...DEFAULT_CONSENT };
  }
}
