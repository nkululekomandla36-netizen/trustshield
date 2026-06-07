import { Router } from "express";
import { CreateThreatReportBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import {
  normalizeCategory,
  normalizeVerdict,
  type ScamCategory,
  type ScanVerdict,
  SCAM_CATEGORIES,
  DEFAULT_CATEGORY,
} from "@workspace/intelligence";

const router = Router();

interface ThreatReport {
  riskLevel: ScanVerdict;
  confidence: number;
  category: ScamCategory;
  executiveSummary: string;
  attackerGoal: string;
  threatTypes: string[];
  redFlags: string[];
  manipulationTactics: string[];
  verdict: string;
  immediateActions: string[];
}

function buildReportPrompt(content: string): string {
  const categoryList = SCAM_CATEGORIES.join(" | ");
  return `You are TrustShield AI, a cybersecurity analyst protecting African and global users from scams. Generate a full structured threat intelligence report for the content below.

Content to analyze:
"""
${content}
"""

Respond with ONLY a single valid JSON object — no markdown, no code fences, no commentary:
{
  "riskLevel": "SAFE" | "CAUTION" | "HIGH_RISK" | "CRITICAL",
  "confidence": <integer 0-100>,
  "category": "${categoryList}",
  "executiveSummary": "<3-4 sentence summary of the threat>",
  "attackerGoal": "<what the scammer is trying to achieve or steal>",
  "threatTypes": ["<all detected attack categories, African-specific where applicable>"],
  "redFlags": ["<comprehensive list of red flags and indicators>"],
  "manipulationTactics": ["<psychological techniques used>"],
  "verdict": "<final verdict with confidence statement, 1-2 sentences>",
  "immediateActions": ["<step-by-step immediate actions the user should take>"]
}

Risk guidance:
- SAFE: looks legitimate, no red flags
- CAUTION: some suspicious indicators but not clearly malicious  
- HIGH_RISK: clear scam, phishing, or fraud indicators
- CRITICAL: HIGH_RISK + credential theft, direct financial loss, or impersonation of a regulated entity (bank, tax authority, police) with confidence ≥ 90

Category guidance — pick the SINGLE best match from this list:
- PHISHING, FRAUD, IMPERSONATION, JOB_SCAM, OTP_SCAM, FAKE_SUPPORT, BUSINESS_PARTNERSHIP, CRYPTO_SCAM, ROMANCE_SCAM, GIVEAWAY_SCAM, AI_IMPERSONATION
- MOBILE_MONEY_SCAM (M-Pesa/EcoCash/Airtel Money/MoMo fraud)
- GRANT_SCAM (SASSA/NSFAS/bursary fake approvals)
- ADVANCE_FEE_SCAM (419/inheritance/next-of-kin)
- SIM_SWAP (SIM porting to intercept OTPs)
- WHATSAPP_HIJACK (6-digit code theft to take over WhatsApp)
- ELECTRICITY_SCAM (fake Eskom/ZESCO tokens)
- SHOPPING_FRAUD (fake listings, deposit-then-disappear)
- PARCEL_SCAM (DHL/Post Office customs fee demands)
- GENERIC_THREAT

Be thorough. This is a professional threat intelligence report.`;
}

function parseThreatReport(text: string): ThreatReport {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const jsonText = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;

  const clampArr = (v: unknown, max: number): string[] => {
    if (!Array.isArray(v)) return [];
    return v
      .filter((x) => x !== null && x !== undefined)
      .map((x) => String(x).trim())
      .filter((x) => x.length > 0)
      .slice(0, max);
  };

  try {
    const p = JSON.parse(jsonText);
    const verdict = normalizeVerdict(String(p.riskLevel ?? "CAUTION"));
    const confidence = Math.max(0, Math.min(100, Math.round(Number(p.confidence ?? 50))));
    const finalVerdict: ScanVerdict = verdict === "CRITICAL" && confidence < 90 ? "HIGH_RISK" : verdict;
    return {
      riskLevel: finalVerdict,
      confidence,
      category: normalizeCategory(String(p.category ?? "")),
      executiveSummary: String(p.executiveSummary ?? "Analysis complete."),
      attackerGoal: String(p.attackerGoal ?? "Unknown attacker objective."),
      threatTypes: clampArr(p.threatTypes, 8),
      redFlags: clampArr(p.redFlags, 12),
      manipulationTactics: clampArr(p.manipulationTactics, 6),
      verdict: String(p.verdict ?? ""),
      immediateActions: clampArr(p.immediateActions, 8),
    };
  } catch {
    return {
      riskLevel: "CAUTION",
      confidence: 50,
      category: DEFAULT_CATEGORY,
      executiveSummary: "Could not fully analyze this content.",
      attackerGoal: "Unknown — manual review recommended.",
      threatTypes: ["Unable to parse AI analysis"],
      redFlags: [],
      manipulationTactics: [],
      verdict: "Analysis incomplete. Treat as suspicious.",
      immediateActions: [
        "Do not click any links in this content",
        "Verify through official channels before acting",
      ],
    };
  }
}

router.post("/threat-report", async (req, res) => {
  const body = CreateThreatReportBody.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ error: "Invalid request", details: body.error });
  }

  let report: ThreatReport;
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: buildReportPrompt(body.data.content) }],
    });
    const block = message.content[0];
    const aiText = block && block.type === "text" ? block.text : "";
    report = parseThreatReport(aiText);
  } catch (err) {
    req.log.error({ err }, "Threat report AI failed — returning fallback");
    report = {
      riskLevel: "CAUTION",
      confidence: 60,
      category: DEFAULT_CATEGORY,
      executiveSummary: "Unable to generate a full report right now. Treat this content as suspicious.",
      attackerGoal: "Unknown — AI verification unavailable.",
      threatTypes: ["Manual review recommended"],
      redFlags: [],
      manipulationTactics: [],
      verdict: "Inconclusive — AI service unavailable. Exercise caution.",
      immediateActions: [
        "Do not click any links until verified",
        "Contact the sender through an official channel",
      ],
    };
  }

  return res.json(report);
});

export default router;
