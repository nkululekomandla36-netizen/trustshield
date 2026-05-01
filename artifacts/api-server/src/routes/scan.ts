import { Router } from "express";
import { db, scansTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateScanBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import {
  type ScamCategory,
  type DeliveryType,
  normalizeCategory,
  normalizeDelivery,
  toDeliveryType,
  SCAM_CATEGORIES,
  DEFAULT_CATEGORY,
} from "@workspace/intelligence";
import { getIntelSummary } from "../lib/intel";

const router = Router();

interface AIVerdict {
  verdict: "SAFE" | "CAUTION" | "HIGH_RISK";
  confidence: number;
  category: ScamCategory;
  summary: string;
  advice: string;
  threats: string[];
}

function buildPrompt(delivery: DeliveryType, content: string): string {
  const categoryList = SCAM_CATEGORIES.join(" | ");
  const isLink = delivery === "LINK";

  const common = `You are a cybersecurity assistant for everyday users. Analyze the following ${isLink ? "URL" : "message"} for signs of phishing, scams, fraud, or malicious intent.

Respond with ONLY a single valid JSON object — no markdown, no code fences, no commentary. Use this exact shape:
{
  "verdict": "SAFE" | "CAUTION" | "HIGH_RISK",
  "confidence": <integer 0-100>,
  "category": "${categoryList}",
  "summary": "<one short sentence describing what this is>",
  "advice": "<2-3 sentence plain-language guidance for a non-technical person>",
  "threats": ["<short label for each red flag, max 6 items>"]
}

Verdict guidance:
- SAFE: looks legitimate, no red flags
- CAUTION: some suspicious indicators but not clearly malicious
- HIGH_RISK: clear scam, phishing, or fraud indicators

Category guidance — pick the SINGLE best match. You MUST return one of these exact strings, no variations:
- PHISHING: fake login pages, lookalike domains, credential-stealing forms
- FRAUD: money/banking scams, fake refunds, payment requests, investment fraud
- IMPERSONATION: pretending to be a trusted brand, agency, or person
- JOB_SCAM: fake job offers, work-from-home schemes, upfront fees
- OTP_SCAM: requests for one-time passwords, PINs, or verification codes
- GENERIC_THREAT: suspicious but doesn't fit above categories, or content is SAFE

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

Look for: urgency/fear tactics, fake bank or delivery alerts, prize/lottery scams, OTP requests, fake job offers, romance scams, crypto investment fraud, impersonation of trusted brands, requests for money or personal info, and grammar inconsistencies.`;
}

function parseVerdict(text: string): AIVerdict {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const jsonText = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;

  try {
    const parsed = JSON.parse(jsonText);
    const verdictRaw = String(parsed.verdict ?? "CAUTION").toUpperCase().replace(/[\s-]/g, "_");
    const verdict: AIVerdict["verdict"] =
      verdictRaw === "SAFE" || verdictRaw === "HIGH_RISK" ? verdictRaw : "CAUTION";

    return {
      verdict,
      confidence: Math.max(0, Math.min(100, Math.round(Number(parsed.confidence ?? 50)))),
      category: normalizeCategory(String(parsed.category ?? "")),
      summary: String(parsed.summary ?? "Analysis complete."),
      advice: String(parsed.advice ?? "Treat this with caution and verify through official channels."),
      threats: Array.isArray(parsed.threats) ? parsed.threats.map(String).slice(0, 6) : [],
    };
  } catch {
    return {
      verdict: "CAUTION",
      confidence: 50,
      category: DEFAULT_CATEGORY,
      summary: "Could not fully analyze this content.",
      advice: "Treat this as suspicious. Do not click links, share personal information, or respond until you can verify the source through an official channel.",
      threats: ["Unable to parse AI analysis"],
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
  // The matcher is deliberately defensive: tolerates missing patterns, missing
  // fields, and any pattern shape. Reads `keywords` (string[]) primarily —
  // populated by lib/intel.ts via the canonical CATEGORY_KEYWORDS taxonomy.
  // Falls back to legacy `keyword` / `type` strings for forward compat with
  // any future pattern shapes. When nothing matches, result is `false` —
  // never a crash.
  //
  // Matching is WORD-BOUNDARY aware (not raw substring): the phrase
  // "verify your account" matches "Please verify your account today" but
  // NOT "preverify your accountant" — protecting against bleed-through
  // false positives from substring matches inside larger words.
  const intel = await getIntelSummary();
  // Pad with whitespace + collapse non-word runs to single spaces so that
  // word-boundary checks work uniformly at start/end of the content.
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
    const text = block && block.type === "text" ? block.text : "";
    aiVerdict = parseVerdict(text);
  } catch (err) {
    req.log.error({ err }, "AI scan failed — returning fallback verdict");
    aiVerdict = {
      verdict: "CAUTION",
      confidence: 60,
      category: DEFAULT_CATEGORY,
      summary: "Unable to fully verify this content right now.",
      advice: "Treat this as suspicious. Avoid clicking links, sharing personal information, or replying until you can verify the source through an official channel.",
      threats: ["AI verification unavailable — manual review recommended"],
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
    threats: (s.threats as string[]) ?? [],
    createdAt: s.createdAt.toISOString(),
  };
}

export default router;
