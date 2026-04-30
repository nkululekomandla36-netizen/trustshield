import type { ScamCategory, DeliveryType } from "./taxonomy";

/**
 * Fuzzy category normaliser — converts any free-form string into a canonical
 * ScamCategory. Uses substring matching so AI variations like
 * "phishing attempt", "fraud scheme", "fake job offer" all map cleanly to the
 * canonical enum. Falls back to GENERIC_THREAT when nothing matches.
 *
 * Use this on UNTRUSTED inputs (AI responses, legacy DB rows, external feeds).
 * For already-canonical values, prefer toScamCategory (exact match).
 */
export function normalizeCategory(value: string): ScamCategory {
  const t = String(value ?? "").toLowerCase();

  if (t.includes("phish")) return "PHISHING";
  if (t.includes("fraud")) return "FRAUD";
  if (t.includes("job")) return "JOB_SCAM";
  if (t.includes("otp")) return "OTP_SCAM";
  if (t.includes("imperson")) return "IMPERSONATION";

  return "GENERIC_THREAT";
}

/**
 * Fuzzy delivery normaliser — converts any free-form string into a canonical
 * DeliveryType. Treats anything that looks like a URL ("http..."/"link") as
 * LINK and everything else as MESSAGE.
 *
 * Use this on UNTRUSTED inputs. For already-canonical values, prefer
 * toDeliveryType (exact match).
 */
export function normalizeDelivery(value: string): DeliveryType {
  const t = String(value ?? "").toLowerCase();

  if (t === "link" || t.includes("http")) return "LINK";

  return "MESSAGE";
}
