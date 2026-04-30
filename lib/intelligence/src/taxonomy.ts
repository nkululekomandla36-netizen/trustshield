export type ScamCategory =
  | "PHISHING"
  | "FRAUD"
  | "IMPERSONATION"
  | "JOB_SCAM"
  | "OTP_SCAM"
  | "GENERIC_THREAT";

export type DeliveryType = "LINK" | "MESSAGE";

export const SCAM_CATEGORIES: readonly ScamCategory[] = [
  "PHISHING",
  "FRAUD",
  "IMPERSONATION",
  "JOB_SCAM",
  "OTP_SCAM",
  "GENERIC_THREAT",
] as const;

export const DELIVERY_TYPES: readonly DeliveryType[] = [
  "LINK",
  "MESSAGE",
] as const;

export const DEFAULT_CATEGORY: ScamCategory = "GENERIC_THREAT";
export const DEFAULT_DELIVERY: DeliveryType = "MESSAGE";

export const CATEGORY_LABEL: Record<ScamCategory, string> = {
  PHISHING: "Phishing",
  FRAUD: "Fraud",
  IMPERSONATION: "Impersonation",
  JOB_SCAM: "Job Scam",
  OTP_SCAM: "OTP Scam",
  GENERIC_THREAT: "Suspicious",
};

export const CATEGORY_DESCRIPTION: Record<ScamCategory, string> = {
  PHISHING:
    "Fake login pages and lookalike sites trying to steal credentials.",
  FRAUD:
    "Money or banking scams asking for payments, refunds, or transfers.",
  IMPERSONATION:
    "Pretending to be a trusted brand, person, or government agency.",
  JOB_SCAM:
    "Fake job offers, work-from-home schemes, or upfront fee requests.",
  OTP_SCAM:
    "Requests for one-time passwords, PINs, or verification codes.",
  GENERIC_THREAT:
    "Suspicious content that doesn't match a specific scam pattern.",
};

export const DELIVERY_LABEL: Record<DeliveryType, string> = {
  LINK: "Link",
  MESSAGE: "Message",
};

export function isScamCategory(value: unknown): value is ScamCategory {
  return (
    typeof value === "string" &&
    (SCAM_CATEGORIES as readonly string[]).includes(value)
  );
}

export function toScamCategory(
  value: unknown,
  fallback: ScamCategory = DEFAULT_CATEGORY,
): ScamCategory {
  if (isScamCategory(value)) return value;
  if (typeof value === "string") {
    const upper = value.toUpperCase().replace(/[\s-]/g, "_");
    if (isScamCategory(upper)) return upper;
  }
  return fallback;
}

export function isDeliveryType(value: unknown): value is DeliveryType {
  return value === "LINK" || value === "MESSAGE";
}

export function toDeliveryType(
  value: unknown,
  fallback: DeliveryType = DEFAULT_DELIVERY,
): DeliveryType {
  if (isDeliveryType(value)) return value;
  if (typeof value === "string") {
    const upper = value.toUpperCase();
    if (isDeliveryType(upper)) return upper;
  }
  return fallback;
}
