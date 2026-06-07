export type ScamCategory =
  | "PHISHING"
  | "FRAUD"
  | "IMPERSONATION"
  | "JOB_SCAM"
  | "OTP_SCAM"
  | "FAKE_SUPPORT"
  | "BUSINESS_PARTNERSHIP"
  | "CRYPTO_SCAM"
  | "ROMANCE_SCAM"
  | "GIVEAWAY_SCAM"
  | "AI_IMPERSONATION"
  | "MOBILE_MONEY_SCAM"
  | "GRANT_SCAM"
  | "ADVANCE_FEE_SCAM"
  | "SIM_SWAP"
  | "WHATSAPP_HIJACK"
  | "ELECTRICITY_SCAM"
  | "SHOPPING_FRAUD"
  | "PARCEL_SCAM"
  | "GENERIC_THREAT";

export type DeliveryType = "LINK" | "MESSAGE";

export type ScanVerdict = "SAFE" | "CAUTION" | "HIGH_RISK" | "CRITICAL";

export const SCAM_CATEGORIES: readonly ScamCategory[] = [
  "PHISHING",
  "FRAUD",
  "IMPERSONATION",
  "JOB_SCAM",
  "OTP_SCAM",
  "FAKE_SUPPORT",
  "BUSINESS_PARTNERSHIP",
  "CRYPTO_SCAM",
  "ROMANCE_SCAM",
  "GIVEAWAY_SCAM",
  "AI_IMPERSONATION",
  "MOBILE_MONEY_SCAM",
  "GRANT_SCAM",
  "ADVANCE_FEE_SCAM",
  "SIM_SWAP",
  "WHATSAPP_HIJACK",
  "ELECTRICITY_SCAM",
  "SHOPPING_FRAUD",
  "PARCEL_SCAM",
  "GENERIC_THREAT",
] as const;

export const DELIVERY_TYPES: readonly DeliveryType[] = [
  "LINK",
  "MESSAGE",
] as const;

export const SCAN_VERDICTS: readonly ScanVerdict[] = [
  "SAFE",
  "CAUTION",
  "HIGH_RISK",
  "CRITICAL",
] as const;

export const DEFAULT_CATEGORY: ScamCategory = "GENERIC_THREAT";
export const DEFAULT_DELIVERY: DeliveryType = "MESSAGE";
export const DEFAULT_VERDICT: ScanVerdict = "CAUTION";

export const CATEGORY_LABEL: Record<ScamCategory, string> = {
  PHISHING: "Phishing",
  FRAUD: "Fraud",
  IMPERSONATION: "Impersonation",
  JOB_SCAM: "Job Scam",
  OTP_SCAM: "OTP Scam",
  FAKE_SUPPORT: "Fake Support",
  BUSINESS_PARTNERSHIP: "Fake Partnership",
  CRYPTO_SCAM: "Crypto Scam",
  ROMANCE_SCAM: "Romance Scam",
  GIVEAWAY_SCAM: "Giveaway Scam",
  AI_IMPERSONATION: "AI Impersonation",
  MOBILE_MONEY_SCAM: "Mobile Money Scam",
  GRANT_SCAM: "Grant Scam",
  ADVANCE_FEE_SCAM: "Advance-Fee Scam",
  SIM_SWAP: "SIM Swap",
  WHATSAPP_HIJACK: "WhatsApp Hijack",
  ELECTRICITY_SCAM: "Electricity Scam",
  SHOPPING_FRAUD: "Shopping Fraud",
  PARCEL_SCAM: "Parcel Scam",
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
  FAKE_SUPPORT:
    "Pretending to be Meta, Google, Apple, or your bank's support team.",
  BUSINESS_PARTNERSHIP:
    "Bogus brand-deal, sponsorship, or collab offers targeting creators and businesses.",
  CRYPTO_SCAM:
    "Fake investments, rug-pulls, airdrops, or 'guaranteed return' crypto offers.",
  ROMANCE_SCAM:
    "Strangers building trust online before asking for money or gifts.",
  GIVEAWAY_SCAM:
    "Fake prizes, lotteries, or 'you've won' messages asking for fees or details.",
  AI_IMPERSONATION:
    "Cloned voices, deepfake videos, or AI-generated messages pretending to be someone you know.",
  MOBILE_MONEY_SCAM:
    "Mobile money fraud (M-Pesa, EcoCash, Airtel Money, MoMo) — fake reversals, PIN requests, or wrong-number transfers.",
  GRANT_SCAM:
    "Fake government grant or bursary messages (SASSA, NSFAS) asking for fees or banking details to 'release' funds.",
  ADVANCE_FEE_SCAM:
    "Advance-fee (419) fraud — inheritance, lottery, or fund-release schemes that require an upfront payment.",
  SIM_SWAP:
    "SIM swap attacks — scammers port your number to a new SIM to intercept your OTPs and take over mobile banking.",
  WHATSAPP_HIJACK:
    "WhatsApp account takeover via OTP theft — scammers request a 6-digit code to hijack your account.",
  ELECTRICITY_SCAM:
    "Fake prepaid electricity token scams (Eskom, ZESCO, TANESCO) or load-shedding related fraud.",
  SHOPPING_FRAUD:
    "Online shopping scams — fake listings, payment-then-no-delivery, or counterfeit goods.",
  PARCEL_SCAM:
    "Fake parcel/courier notifications (DHL, FedEx, Post Office) demanding a customs or release fee.",
  GENERIC_THREAT:
    "Suspicious content that doesn't match a specific scam pattern.",
};

export const DELIVERY_LABEL: Record<DeliveryType, string> = {
  LINK: "Link",
  MESSAGE: "Message",
};

export const VERDICT_LABEL: Record<ScanVerdict, string> = {
  SAFE: "Safe",
  CAUTION: "Caution",
  HIGH_RISK: "High Risk",
  CRITICAL: "Critical",
};

/**
 * Lowercased high-signal phrases used by the intel matcher to decide
 * whether a scan's content fits a trending/rising scam category.
 *
 * Discipline: every entry must be a phrase rare enough in benign messages
 * that a single match is meaningful. AVOID single words ("urgent",
 * "verify"), common verbs ("send money"), or legitimate UX phrases
 * ("verification code", "reset your password" — both appear in real
 * login emails). Matching is word-boundary based (see scan.ts), so
 * substrings inside larger words won't match, but cross-word phrases
 * will. Keep this list curated, not exhaustive.
 */
export const CATEGORY_KEYWORDS: Record<ScamCategory, readonly string[]> = {
  PHISHING: [
    "verify your account immediately",
    "your account has been suspended",
    "click here to confirm your identity",
    "unusual sign-in attempt detected",
    "confirm your account or it will be",
  ],
  FRAUD: [
    "wire transfer to this account",
    "purchase gift cards and send",
    "claim your prize now",
    "you have won a",
    "process your tax refund",
  ],
  IMPERSONATION: [
    "this is the irs",
    "this is your bank calling",
    "from amazon support team",
    "from apple support team",
    "from microsoft support team",
  ],
  JOB_SCAM: [
    "earn $500 a day from home",
    "no experience required apply now",
    "guaranteed income working from home",
    "pay a registration fee to start",
    "training fee required",
  ],
  OTP_SCAM: [
    "do not share this code with anyone",
    "share the code i just sent",
    "tell me the verification code",
    "what is the otp you received",
  ],
  FAKE_SUPPORT: [
    "your meta account will be disabled",
    "your facebook page violates",
    "google security team has detected",
    "apple support has locked",
    "your account has been flagged by our support",
  ],
  BUSINESS_PARTNERSHIP: [
    "brand collaboration opportunity",
    "we want to sponsor your channel",
    "paid partnership with our brand",
    "send us your bank details to receive payment",
    "we love your content and want to collab",
  ],
  CRYPTO_SCAM: [
    "guaranteed returns on bitcoin",
    "double your crypto in 24 hours",
    "exclusive airdrop you must claim",
    "send 0.1 eth to receive",
    "join our private trading group",
  ],
  ROMANCE_SCAM: [
    "i feel like i've known you forever",
    "send me a gift card so i can",
    "i need money for a plane ticket",
    "my wallet is stuck and i need",
    "trust me with your heart",
  ],
  GIVEAWAY_SCAM: [
    "congratulations you have been selected",
    "claim your free iphone today",
    "you are today's lucky winner",
    "pay shipping to receive your prize",
    "complete this survey to claim",
  ],
  AI_IMPERSONATION: [
    "this is your son calling",
    "mom i'm in trouble please send",
    "i lost my phone this is my new number",
    "ceo here send the wire",
    "voice message from a family member asking",
  ],
  MOBILE_MONEY_SCAM: [
    "i sent money to your account by mistake",
    "please reverse the payment i sent",
    "confirm your mpesa pin to receive",
    "your ecocash account has been suspended",
    "send the airtime to this number",
  ],
  GRANT_SCAM: [
    "your sassa grant has been approved",
    "claim your nsfas allowance now",
    "pay a fee to release your grant",
    "update your sassa banking details",
    "your bursary application requires payment",
  ],
  ADVANCE_FEE_SCAM: [
    "pay a clearance fee to receive",
    "you are the next of kin",
    "pay a small fee to release your funds",
    "transfer fee to claim your",
    "unclaimed inheritance waiting for you",
  ],
  SIM_SWAP: [
    "your sim card will be deactivated",
    "rica your sim to avoid disconnection",
    "port your number to keep service",
    "your number will be ported unless",
    "verify your sim to avoid suspension",
  ],
  WHATSAPP_HIJACK: [
    "forward me the 6 digit code",
    "send me the verification code you just received",
    "whatsapp sent you a code please share it",
    "i accidentally sent the otp to your number",
    "confirm your whatsapp with the code",
  ],
  ELECTRICITY_SCAM: [
    "free electricity tokens for load shedding",
    "your eskom prepaid meter needs updating",
    "claim your free electricity units now",
    "municipal electricity rebate available",
    "recharge your meter with this token",
  ],
  SHOPPING_FRAUD: [
    "pay now and we will deliver tomorrow",
    "transfer to reserve the item",
    "buy now before stock runs out pay first",
    "item available send payment to secure",
    "deposit required to hold your order",
  ],
  PARCEL_SCAM: [
    "your parcel is being held at customs",
    "pay a release fee for your package",
    "your dhl package requires payment to deliver",
    "customs clearance fee for your shipment",
    "your post office parcel awaits collection fee",
  ],
  GENERIC_THREAT: [
    "urgent action required within 24 hours",
    "final warning before legal action",
    "immediate response required to avoid",
  ],
};

export function keywordsFor(category: ScamCategory): readonly string[] {
  return CATEGORY_KEYWORDS[category] ?? [];
}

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

export function isScanVerdict(value: unknown): value is ScanVerdict {
  return (
    typeof value === "string" &&
    (SCAN_VERDICTS as readonly string[]).includes(value)
  );
}
