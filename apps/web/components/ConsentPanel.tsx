"use client";

import { useState, useSyncExternalStore } from "react";

type Consent = { decided: boolean; analytics: boolean; advertising: boolean };

const listeners = new Set<() => void>();
const SERVER_CONSENT: Consent = { decided: false, analytics: false, advertising: false };
let cachedRaw = "";
let cachedConsent: Consent = SERVER_CONSENT;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readConsent(): Consent {
  const raw = document.cookie.split("; ").find((part) => part.startsWith("pd_consent=")) ?? "";
  if (raw === cachedRaw) return cachedConsent;
  cachedRaw = raw;
  if (!raw) {
    cachedConsent = SERVER_CONSENT;
    return cachedConsent;
  }
  try {
    cachedConsent = JSON.parse(decodeURIComponent(raw.slice("pd_consent=".length))) as Consent;
  } catch {
    cachedConsent = SERVER_CONSENT;
  }
  return cachedConsent;
}

function writeConsent(consent: Consent) {
  document.cookie = `pd_consent=${encodeURIComponent(JSON.stringify({ version: "consent-v1", necessary: true, ...consent }))}; Path=/; Max-Age=15552000; SameSite=Lax`;
  cachedRaw = "";
  emit();
}

export function ConsentPanel() {
  const consent = useSyncExternalStore(subscribe, readConsent, () => SERVER_CONSENT);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  if (consent.decided) {
    return (
      <p className="shell muted">
        Cookie choice saved.{" "}
        <button className="btn" type="button" onClick={() => writeConsent({ decided: false, analytics: false, advertising: false })}>
          Change cookie choices
        </button>
      </p>
    );
  }

  return (
    <section className="cookie" aria-labelledby="cookie-title">
      <div className="shell">
        <h2 id="cookie-title">Cookie choices</h2>
        <p>Necessary storage keeps the site working. Analytics and advertising stay off unless you choose them. Reject and accept are equally available.</p>
        <label><input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} /> Analytics</label>{" "}
        <label><input type="checkbox" checked={advertising} onChange={(event) => setAdvertising(event.target.checked)} /> Advertising</label>
        <div className="cookie-actions">
          <button className="btn" type="button" onClick={() => writeConsent({ decided: true, analytics: false, advertising: false })}>Reject optional cookies</button>
          <button className="btn" type="button" onClick={() => writeConsent({ decided: true, analytics, advertising })}>Save choices</button>
          <button className="btn" type="button" onClick={() => writeConsent({ decided: true, analytics: true, advertising: true })}>Accept optional cookies</button>
        </div>
      </div>
    </section>
  );
}
