import type { ScamCategory, DeliveryType, ScanVerdict } from "./taxonomy";

/**
 * Fuzzy category normaliser — converts any free-form string into a canonical
 * ScamCategory. Uses substring matching so AI variations like
 * "phishing attempt", "fake meta support", "crypto investment scam",
 * "romance scammer", "fake giveaway" all map cleanly to the canonical enum.
 * Falls back to GENERIC_THREAT when nothing matches.
 *
 * First-match-wins precedence (top to bottom):
 *   phishing → mobile_money → grant → advance_fee → fraud → job → otp →
 *   fake_support → business_partnership → crypto → romance → giveaway →
 *   ai_impersonation → impersonation → generic_threat
 *
 * The African-context buckets (mobile_money, grant, advance_fee) are matched
 * before the generic "fraud" bucket so an AI returning "mobile money fraud",
 * "grant fraud", or "419 fraud" lands in the specific bucket, not FRAUD.
 * Likewise the more specific buckets (fake_support, ai_impersonation) are
 * matched before the generic "impersonation" bucket so an AI returning
 * "fake meta support" or "ai voice clone" lands in the right place.
 *
 * Use this on UNTRUSTED inputs (AI responses, legacy DB rows, external feeds).
 * For already-canonical values, prefer toScamCategory (exact match).
 */
export function normalizeCategory(value: string): ScamCategory {
  const t = String(value ?? "").toLowerCase();

  if (t.includes("phish")) return "PHISHING";

  if (
    t.includes("m-pesa") ||
    t.includes("mpesa") ||
    t.includes("ecocash") ||
    t.includes("airtel money") ||
    t.includes("airtelmoney") ||
    t.includes("mobile money") ||
    t.includes("mobile-money") ||
    t.includes("mobile_money") ||
    t.includes("momo")
  )
    return "MOBILE_MONEY_SCAM";

  if (
    t.includes("sassa") ||
    t.includes("nsfas") ||
    t.includes("social grant") ||
    t.includes("government grant") ||
    t.includes("grant scam") ||
    t.includes("grant_scam") ||
    t.includes("grant fraud") ||
    t.includes("bursary") ||
    t.includes("relief fund")
  )
    return "GRANT_SCAM";

  if (
    t.includes("419") ||
    t.includes("advance fee") ||
    t.includes("advance-fee") ||
    t.includes("advance_fee") ||
    t.includes("next of kin") ||
    t.includes("inheritance") ||
    t.includes("unclaimed funds")
  )
    return "ADVANCE_FEE_SCAM";

  if (t.includes("fraud")) return "FRAUD";
  if (t.includes("job") || t.includes("work from home") || t.includes("employment"))
    return "JOB_SCAM";
  if (t.includes("otp") || t.includes("one-time") || t.includes("one time password"))
    return "OTP_SCAM";

  if (
    t.includes("fake support") ||
    t.includes("fake_support") ||
    t.includes("tech support") ||
    t.includes("meta support") ||
    t.includes("facebook support") ||
    t.includes("google support") ||
    t.includes("apple support") ||
    t.includes("microsoft support") ||
    t.includes("banking support") ||
    t.includes("customer support scam")
  )
    return "FAKE_SUPPORT";

  if (
    t.includes("partnership") ||
    t.includes("collab") ||
    t.includes("sponsor") ||
    t.includes("brand deal") ||
    t.includes("business_partnership") ||
    t.includes("business partnership")
  )
    return "BUSINESS_PARTNERSHIP";

  if (
    t.includes("crypto") ||
    t.includes("bitcoin") ||
    t.includes("ethereum") ||
    t.includes("nft") ||
    t.includes("airdrop") ||
    t.includes("rug pull") ||
    t.includes("token sale")
  )
    return "CRYPTO_SCAM";

  if (
    t.includes("romance") ||
    t.includes("dating") ||
    t.includes("catfish") ||
    t.includes("love scam")
  )
    return "ROMANCE_SCAM";

  if (
    t.includes("giveaway") ||
    t.includes("lottery") ||
    t.includes("sweepstake") ||
    t.includes("prize draw") ||
    t.includes("you've won") ||
    t.includes("you have won") ||
    t.includes("free iphone") ||
    t.includes("free gift")
  )
    return "GIVEAWAY_SCAM";

  if (
    t.includes("ai imperson") ||
    t.includes("ai_imperson") ||
    t.includes("deepfake") ||
    t.includes("deep fake") ||
    t.includes("voice clone") ||
    t.includes("ai voice") ||
    t.includes("ai-generated")
  )
    return "AI_IMPERSONATION";

  if (t.includes("imperson")) return "IMPERSONATION";

  if (
    t.includes("sim swap") ||
    t.includes("sim_swap") ||
    t.includes("rica your sim") ||
    t.includes("port your number") ||
    t.includes("replace your sim") ||
    t.includes("sim card deactivat")
  )
    return "SIM_SWAP";

  if (
    t.includes("whatsapp hijack") ||
    t.includes("whatsapp_hijack") ||
    t.includes("whatsapp code") ||
    t.includes("forward the code") ||
    t.includes("6-digit code") ||
    t.includes("6 digit code")
  )
    return "WHATSAPP_HIJACK";

  if (
    t.includes("eskom") ||
    t.includes("prepaid electricit") ||
    t.includes("electricity token") ||
    t.includes("electricity scam") ||
    t.includes("electricity_scam") ||
    t.includes("load shedding") ||
    t.includes("zesco") ||
    t.includes("tanesco")
  )
    return "ELECTRICITY_SCAM";

  if (
    t.includes("shopping fraud") ||
    t.includes("shopping_fraud") ||
    t.includes("online shopping scam") ||
    t.includes("fake listing") ||
    t.includes("pay first and")
  )
    return "SHOPPING_FRAUD";

  if (
    t.includes("parcel scam") ||
    t.includes("parcel_scam") ||
    t.includes("courier scam") ||
    t.includes("customs fee") ||
    t.includes("customs clearance fee") ||
    t.includes("package held at") ||
    t.includes("dhl fee") ||
    t.includes("fedex fee")
  )
    return "PARCEL_SCAM";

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

/**
 * Fuzzy verdict normaliser — converts any free-form string into a canonical
 * ScanVerdict (SAFE | CAUTION | HIGH_RISK | CRITICAL). Handles AI variants
 * like "critical risk", "high risk", "very high", "warning", etc.
 *
 * Falls back to CAUTION when nothing matches — never SAFE, since the
 * default for unknown content should be cautious.
 */
export function normalizeVerdict(value: string): ScanVerdict {
  const t = String(value ?? "")
    .toUpperCase()
    .replace(/[\s-]/g, "_");

  if (t === "SAFE" || t === "HIGH_RISK" || t === "CRITICAL" || t === "CAUTION")
    return t;

  if (t.includes("CRITICAL") || t.includes("SEVERE") || t.includes("EXTREME"))
    return "CRITICAL";
  if (
    t.includes("HIGH") ||
    t.includes("DANGER") ||
    t.includes("MALICIOUS") ||
    t.includes("SCAM")
  )
    return "HIGH_RISK";
  if (t === "OK" || t === "CLEAN" || t.includes("LEGITIMATE")) return "SAFE";

  return "CAUTION";
}
