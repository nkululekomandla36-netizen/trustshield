import { Router } from "express";
import { db, scansTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateScanBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import {
  type ScamCategory,
  type DeliveryType,
  type ScanVerdict,
  normalizeCategory,
  normalizeDelivery,
  normalizeVerdict,
  toDeliveryType,
  SCAM_CATEGORIES,
  DEFAULT_CATEGORY,
} from "@workspace/intelligence";
import { getIntelSummary } from "../lib/intel";

const router = Router();

interface AIVerdict {
  verdict: ScanVerdict;
  confidence: number;
  category: ScamCategory;
  summary: string;
  advice: string;
  threats: string[];
  manipulationTactics: string[];
  nextSteps: string[];
}

const TACTIC_VOCAB = [
  "false urgency",
  "fake authority",
  "fear appeal",
  "scarcity",
  "reciprocity",
  "social proof",
  "isolation",
  "flattery",
];

function buildPrompt(delivery: DeliveryType, content: string): string {
  const categoryList = SCAM_CATEGORIES.join(" | ");
  const isLink = delivery === "LINK";

  const common = `You are a cybersecurity assistant for everyday users. Analyze the following ${isLink ? "URL" : "message"} for signs of phishing, scams, fraud, or malicious intent.

Respond with ONLY a single valid JSON object — no markdown, no code fences, no commentary. Use this exact shape:
{
  "verdict": "SAFE" | "CAUTION" | "HIGH_RISK" | "CRITICAL",
  "confidence": <integer 0-100>,
  "category": "${categoryList}",
  "summary": "<one short sentence describing what this is>",
  "advice": "<2-3 sentence plain-language guidance for a non-technical person>",
  "threats": ["<short label for each red flag, max 6 items>"],
  "manipulationTactics": ["<persuasion technique, max 5 items>"],
  "nextSteps": ["<concrete short action the user should take, max 5 items>"]
}

Verdict guidance:
- SAFE: looks legitimate, no red flags
- CAUTION: some suspicious indicators but not clearly malicious
- HIGH_RISK: clear scam, phishing, or fraud indicators
- CRITICAL: HIGH_RISK AND (confidence ≥ 90) AND involves credential theft, direct financial loss, or impersonation of a regulated entity (bank, tax authority, police, healthcare)

Category guidance — pick the SINGLE best match. You MUST return one of these exact strings, no variations:
- PHISHING: fake login pages, lookalike domains, credential-stealing forms
- FRAUD: money/banking scams, fake refunds, payment requests, investment fraud
- IMPERSONATION: generic impersonation of a trusted brand, agency, or person
- JOB_SCAM: fake job offers, work-from-home schemes, upfront fees
- OTP_SCAM: requests for one-time passwords, PINs, or verification codes
- FAKE_SUPPORT: pretending to be Meta/Facebook/Google/Apple/Microsoft/banking support
- BUSINESS_PARTNERSHIP: fake brand-deal, sponsorship, or creator-collab offers
- CRYPTO_SCAM: crypto/NFT/airdrop scams, fake exchanges, "guaranteed returns"
- ROMANCE_SCAM: online relationship building leading to money/gift requests
- GIVEAWAY_SCAM: fake prize, lottery, sweepstakes, or "you've won" messages
- AI_IMPERSONATION: cloned voices, deepfakes, or AI-generated messages pretending to be someone known to the user
- MOBILE_MONEY_SCAM: mobile money fraud (M-Pesa, EcoCash, Airtel Money, MoMo) — fake reversals, "I sent money by mistake", PIN/agent requests, wrong-number transfers
- GRANT_SCAM: fake government grant or bursary messages (SASSA, NSFAS) asking for a fee or banking details to release funds
- ADVANCE_FEE_SCAM: advance-fee / 419 fraud — inheritance, lottery, next-of-kin, or fund-release schemes requiring an upfront "clearance"/"transfer" fee
- SIM_SWAP: SIM swap attacks — porting a number to a new SIM to intercept OTPs and take over mobile banking
- WHATSAPP_HIJACK: WhatsApp account takeover via OTP theft — asking the victim to forward a 6-digit code
- ELECTRICITY_SCAM: fake prepaid electricity tokens (Eskom, ZESCO, TANESCO) or load-shedding-related fraud
- SHOPPING_FRAUD: fake online listings, pay-then-no-delivery, or deposit-to-reserve scams
- PARCEL_SCAM: fake parcel/courier notifications (DHL, FedEx, Post Office) demanding a customs or release fee
- GENERIC_THREAT: suspicious but doesn't fit above categories, or content is SAFE

Manipulation tactics — prefer terms from this vocabulary when applicable, but free-form is allowed: ${TACTIC_VOCAB.join(", ")}.

Next steps — short imperative actions like "Do not click the link", "Call your bank using the number on the back of your card", "Block and report the sender".

`;

  if (isLink) {
    return `${common}URL to analyze:
${content}

Look for: lookalike domains, suspicious TLDs, URL shorteners hiding destinations, encoded characters, IP addresses instead of domains, brand impersonation, fake login pages, and known scam patterns.`;
  }

  return `${common}Message to analyze:
"""
${content}
"""

Look for: urgency/fear tactics, fake bank or delivery alerts, prize/lottery scams, OTP requests, fake job offers, romance scams, crypto investment fraud, fake brand-partnership offers, fake Meta/Google/Apple/bank support, AI-impersonation patterns (cloned voice, "this is your son", "new number"), impersonation of trusted brands, requests for money or personal info, and grammar inconsistencies. Be especially alert to African-context scams: mobile money fraud (M-Pesa, EcoCash, Airtel Money, MoMo — fake reversals, "I sent money by mistake", PIN requests), fake government grant/bursary messages (SASSA, NSFAS) demanding fees, advance-fee / 419 fraud (inheritance, next-of-kin, fund-release schemes requiring an upfront fee), SIM swap attacks (port your number/replace your SIM), WhatsApp OTP hijacking (forward me the 6-digit code), fake electricity token scams (Eskom, ZESCO), online shopping deposit fraud, and fake parcel/customs fee demands (DHL, Post Office).`;
}

function clampStrArr(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string | number | boolean => v !== null && v !== undefined)
    .map((v) => String(v).trim())
    .filter((v) => v.length > 0)
    .slice(0, max);
}

function parseVerdict(text: string): AIVerdict {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const jsonText =
    start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;

  try {
    const parsed = JSON.parse(jsonText);
    const verdict = normalizeVerdict(String(parsed.verdict ?? "CAUTION"));
    const confidence = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.confidence ?? 50))),
    );

    // Enforce CRITICAL gate: only allow CRITICAL when confidence ≥ 90.
    // The AI's category/summary already encodes whether it's a credential
    // theft / financial / regulated-entity scam; we trust the model to
    // self-elect CRITICAL but downgrade if confidence is too low.
    const finalVerdict: ScanVerdict =
      verdict === "CRITICAL" && confidence < 90 ? "HIGH_RISK" : verdict;

    return {
      verdict: finalVerdict,
      confidence,
      category: normalizeCategory(String(parsed.category ?? "")),
      summary: String(parsed.summary ?? "Analysis complete."),
      advice: String(
        parsed.advice ??
          "Treat this with caution and verify through official channels.",
      ),
      threats: clampStrArr(parsed.threats, 6),
      manipulationTactics: clampStrArr(parsed.manipulationTactics, 5),
      nextSteps: clampStrArr(parsed.nextSteps, 5),
    };
  } catch {
    return {
      verdict: "CAUTION",
      confidence: 50,
      category: DEFAULT_CATEGORY,
      summary: "Could not fully analyze this content.",
      advice:
        "Treat this as suspicious. Do not click links, share personal information, or respond until you can verify the source through an official channel.",
      threats: ["Unable to parse AI analysis"],
      manipulationTactics: [],
      nextSteps: [
        "Do not click any links in this message",
        "Verify the sender through an official channel",
      ],
    };
  }
}

router.post("/scan", async (req, res) => {
  const body = CreateScanBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: "Invalid request", details: body.error });
  }

  const delivery = toDeliveryType(body.data.delivery);
  const { content } = body.data;

  // Match scan content against trending/rising intel patterns.
  // (Defensive matching; see file history for rationale.)
  const intel = await getIntelSummary();
  const text = ` ${content.toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim()} `;

  const phraseMatches = (phrase: string): boolean => {
    const v = phrase.toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();
    if (v.length === 0) return false;
    return text.includes(` ${v} `);
  };

  const matchesPattern = (patterns: ReadonlyArray<unknown> = []) =>
    patterns.some((p) => {
      if (!p || typeof p !== "object") return false;
      const obj = p as {
        keywords?: unknown;
        keyword?: unknown;
        type?: unknown;
      };
      const candidates: string[] = [];
      if (Array.isArray(obj.keywords)) {
        for (const k of obj.keywords) {
          if (typeof k === "string") candidates.push(k);
        }
      }
      if (typeof obj.keyword === "string") candidates.push(obj.keyword);
      if (typeof obj.type === "string") candidates.push(obj.type);
      return candidates.some(phraseMatches);
    });

  const isTrending = matchesPattern(intel.trending);
  const isRising = matchesPattern(intel.rising);
  req.log.info(
    {
      isTrending,
      isRising,
      trendingCount: intel.trending.length,
      risingCount: intel.rising.length,
    },
    "intel match for scan",
  );

  let aiVerdict: AIVerdict;
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: buildPrompt(delivery, content) }],
    });

    const block = message.content[0];
    const aiText = block && block.type === "text" ? block.text : "";
    aiVerdict = parseVerdict(aiText);
  } catch (err) {
    req.log.error({ err }, "AI scan failed — returning fallback verdict");
    aiVerdict = {
      verdict: "CAUTION",
      confidence: 60,
      category: DEFAULT_CATEGORY,
      summary: "Unable to fully verify this content right now.",
      advice:
        "Treat this as suspicious. Avoid clicking links, sharing personal information, or replying until you can verify the source through an official channel.",
      threats: ["AI verification unavailable — manual review recommended"],
      manipulationTactics: [],
      nextSteps: [
        "Do not click any links until verified",
        "Contact the sender through an official channel",
      ],
    };
  }

  const [saved] = await db
    .insert(scansTable)
    .values({
      delivery,
      category: aiVerdict.category,
      content,
      verdict: aiVerdict.verdict,
      confidence: aiVerdict.confidence,
      summary: aiVerdict.summary,
      advice: aiVerdict.advice,
      threats: aiVerdict.threats,
      manipulationTactics: aiVerdict.manipulationTactics,
      nextSteps: aiVerdict.nextSteps,
    })
    .returning();

  const intelligence = {
    isTrending,
    isRising,
    level: isTrending ? "HIGH" : isRising ? "MEDIUM" : "LOW",
    message: isTrending
      ? "🚨 This scam pattern is currently trending"
      : isRising
        ? "⚠ This scam pattern is increasing recently"
        : null,
  } as const;

  return res.json({
    ...formatScan(saved),
    intelligence,
  });
});

router.get("/history", async (req, res) => {
  const raw = Number(req.query.limit);
  const limit = Number.isFinite(raw) && raw > 0 ? Math.min(Math.floor(raw), 100) : 50;
  const rows = await db
    .select()
    .from(scansTable)
    .orderBy(desc(scansTable.createdAt))
    .limit(limit);

  return res.json(rows.map(formatScan));
});

router.delete("/history", async (_req, res) => {
  await db.delete(scansTable);
  return res.status(204).send();
});

router.delete("/history/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  await db.delete(scansTable).where(eq(scansTable.id, id));
  return res.status(204).send();
});

function formatScan(s: typeof scansTable.$inferSelect) {
  return {
    ...s,
    delivery: normalizeDelivery(s.delivery),
    category: normalizeCategory(s.category),
    verdict: normalizeVerdict(s.verdict),
    threats: (s.threats as string[]) ?? [],
    manipulationTactics: (s.manipulationTactics as string[]) ?? [],
    nextSteps: (s.nextSteps as string[]) ?? [],
    createdAt: s.createdAt.toISOString(),
  };
}

export default router;
