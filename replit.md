# Workspace

## Overview

TrustShield — a personal scam scanner for everyday users. Paste any suspicious link or message (SMS, WhatsApp, email) and AI analyzes it for phishing, fraud, and scams in seconds. Returns a clear verdict (Safe / Caution / High Risk), confidence score, red flags, and plain-language advice. All scans are saved to history.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **TypeScript**: 5.9
- **Web frontend**: React + Vite (artifacts/trustshield) at `/`
- **Mobile app**: Expo (artifacts/trustshield-mobile) at `/mobile/` — iOS / Android via Expo Go, web preview included. Built with NativeTabs (liquid glass on iOS 26) and 4 tabs: Scan, Alerts, Learn, History. Consumes the same `/api` endpoints via the generated `@workspace/api-client-react` hooks (`setBaseUrl` configured from `EXPO_PUBLIC_DOMAIN`).
- **API**: Express 5 (artifacts/api-server) at `/api`
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: Anthropic Claude Sonnet 4.6 via Replit AI Integrations (no API key required)
- **API codegen**: Orval from OpenAPI spec

## Features

- **Scan** — Single smart input that auto-detects link vs. message; live red-flag warnings as you type; ⌘/Ctrl+Enter to scan; AI verdict with confidence bar, threats, and advice; Report-this-scam and Protect-family actions on the result
- **Security Score** — 0-100 score (Strong ≥80, Watchful ≥50, At Risk <50) calculated from scan history, displayed at the top of Scan
- **Alerts** — Curated trending scams (one per category, covering all 12) plus a live "Reported by users" feed, with horizontal category filter chips
- **Learn** — Six core safety rules in a card grid
- **History** — Past scans with expand/delete/clear and horizontal category filter chips (test IDs: `filter-categories`, `filter-chip-{CAT}`, `empty-filter`)
- **Manipulation tactics & next steps** — Every scan result surfaces a `manipulationTactics[]` badge row (Urgency, Authority, Fear, Scarcity, Reciprocity, Social Proof, etc.) and a `nextSteps[]` action list, rendered on both web (`section-next-steps`) and mobile (`testID="section-next-steps"`).
- **Push-like alerts** — One-shot welcome toast on app load (per session) highlighting current threats
- **AI fallback** — If the AI service is unreachable, the scan still completes with a CAUTION verdict and safe-default advice instead of failing

## Endpoints

- `POST /api/scan` — Scan a link or message; returns verdict + advice and saves to history
- `GET /api/history` — List recent scans
- `DELETE /api/history` — Clear all history
- `DELETE /api/history/:id` — Delete a single scan
- `GET /api/reports` — Community-reported scams
- `POST /api/reports` — Report a scam to the community feed

## DB Tables

- `scans` — Saved scan results (delivery, category, content, verdict, confidence, summary, advice, threats[])
- `reports` — User-submitted scam reports (delivery, category, content)

## Scam Taxonomy (canonical, ONE STANDARD across web / mobile / API)

Defined once in `lib/intelligence/src/taxonomy.ts` and re-exported from `@workspace/intelligence`. The OpenAPI spec mirrors these as `ScamCategory` and `DeliveryType` enums. Web and mobile artifacts both depend on `@workspace/intelligence` and re-export the canonical types from their local `lib/scam-detect.ts`.

- **`DeliveryType`** = `"LINK" | "MESSAGE"` — *how* the content arrived (delivery channel). Stored in the `delivery` column. **Always UPPERCASE** — the API rejects lowercase values with HTTP 400.
- **`ScamCategory`** = `"PHISHING" | "FRAUD" | "IMPERSONATION" | "JOB_SCAM" | "OTP_SCAM" | "FAKE_SUPPORT" | "BUSINESS_PARTNERSHIP" | "CRYPTO_SCAM" | "ROMANCE_SCAM" | "GIVEAWAY_SCAM" | "AI_IMPERSONATION" | "MOBILE_MONEY_SCAM" | "GRANT_SCAM" | "ADVANCE_FEE_SCAM" | "GENERIC_THREAT"` (15 categories) — *what kind* of scam. Stored in the `category` column. Default `"GENERIC_THREAT"`. The Anthropic prompt asks the model to classify each scan into one of these. The last three are African-context categories: `MOBILE_MONEY_SCAM` (M-Pesa, EcoCash, Airtel Money, MoMo — fake reversals, PIN requests, wrong-number transfers), `GRANT_SCAM` (SASSA, NSFAS, bursary — fake approvals demanding fees/banking details), `ADVANCE_FEE_SCAM` (419 / inheritance / next-of-kin / fund-release schemes needing an upfront fee). In `normalizeCategory`, these three are matched BEFORE the generic `fraud` bucket so AI variants like `"mobile money fraud"`, `"grant fraud"`, or `"419 fraud"` land in the specific bucket rather than `FRAUD`.
- **`ScanVerdict`** = `"SAFE" | "CAUTION" | "HIGH_RISK" | "CRITICAL"` — 4-tier verdict. Colors: SAFE=green, CAUTION=amber, HIGH_RISK=orange, CRITICAL=red. CRITICAL is gated server-side to require confidence ≥90 in `parseVerdict`; lower-confidence "critical" predictions are demoted to HIGH_RISK to prevent over-alarming. Security-score weights: CRITICAL −25, HIGH_RISK −15, CAUTION −5, SAFE +2.

These are **independent dimensions** — a phishing attack can arrive as a link OR a message. The intel feed (`/api/intel/feed`, `/api/intel/rising`) aggregates by `category`, NOT by delivery type.

**Strict AI output rule + fuzzy normaliser layer:** the AI is NOT allowed to return free-form types.
- **At the API edge** — Zod strictly validates `delivery` against `["LINK","MESSAGE"]` (HTTP 400 on anything else). Client contract is non-negotiable.
- **Internally** — a fuzzy normaliser at `lib/intelligence/src/normalize.ts` (`normalizeCategory`, `normalizeDelivery`) runs on every AI response, every DB read, and every report write. Substring-matches dirty inputs (e.g. AI returns `"phishing attempt"` → `PHISHING`, `"fake job offer"` → `JOB_SCAM`, legacy `"link"` → `LINK`, `"https://..."` → `LINK`). First-match-wins precedence: phish → fraud → job → otp → fake_support → partnership → crypto → romance → giveaway → ai_impersonation → imperson, fallback `GENERIC_THREAT`. Free-form delivery falls back to `MESSAGE`. This ensures legacy and AI-variant data is canonicalised on read without ever persisting garbage.

Canonical scan/report response shape:
```ts
// GET /history (Scan)
{
  id: number,
  delivery: "LINK" | "MESSAGE",
  category: ScamCategory,
  verdict: ScanVerdict,                  // SAFE | CAUTION | HIGH_RISK | CRITICAL
  confidence: 0..100,
  summary: string,
  advice: string,
  threats: string[],
  manipulationTactics: string[],         // e.g. "Urgency", "Authority", "Fear" — persisted jsonb
  nextSteps: string[],                   // actionable user-facing steps — persisted jsonb
  createdAt: ISO8601 string
}

// POST /scan (ScanResponse = Scan + intelligence)
// `intelligence` is a scan-time signal — NOT persisted, NOT returned by /history.
{
  ...Scan,
  intelligence: {
    isTrending: boolean,                     // matched a currently trending pattern
    isRising:   boolean,                     // matched a pattern with rising volume
    level: "HIGH" | "MEDIUM" | "LOW",        // HIGH if trending, MEDIUM if rising, LOW otherwise
    message: string | null                   // human-readable signal; null when LOW
  }
}
```

**Intelligence pipeline** (computed inside `POST /api/scan` before AI call):
- `getIntelSummary()` in `artifacts/api-server/src/lib/intel.ts` returns `{ updatedAt, trending, rising }` derived from reports in the last 48h. Each pattern carries `keywords: readonly string[]` populated by `keywordsFor(category)` from the canonical `CATEGORY_KEYWORDS` map in `lib/intelligence/src/taxonomy.ts`. Shared by `/intel/feed` and `/intel/rising` routes (also documented in OpenAPI as `TrendingCategory.keywords` / `RisingCategory.keywords`).
- A defensive `matchesPattern()` in `routes/scan.ts` checks scan content against each pattern's `keywords` array — falls back to legacy `keyword`/`type` strings for forward compat. **Word-boundary matching**: both content and candidate phrases are lowercased and have non-word runs collapsed to single spaces, then the candidate is checked as `" {phrase} "` to require word edges. This defeats false positives like `"preverify accountant"` matching `"verify your account"`. Live: a scan whose content contains any high-signal pattern phrase (e.g. `"verify your account immediately"` for trending PHISHING) sets `isTrending=true` → `level: "HIGH"` → red banner. Tolerant of any pattern shape; never crashes.
- UI banner: `data-testid="banner-intelligence"` on web (`role="status"` + `aria-live="polite"` for non-disruptive announcement — note `role="alert"` would conflict with polite by implying assertive) and `testID="banner-intelligence"` on mobile (`accessible` + `accessibilityLabel` synthesizing level + message + `accessibilityLiveRegion="polite"`). Inserted between threats and advice in `VerdictResult` (web) and the scan result block (mobile). HIGH = red `#ff1744`, MEDIUM = amber `#ffaa00`. Web uses Tailwind `red-500/10` / `amber-500/10` palette equivalents.

Helpers in `@workspace/intelligence`:
- **Strict (exact match)** — `isScamCategory`, `toScamCategory`, `isDeliveryType`, `toDeliveryType`. Use for already-trusted canonical values.
- **Fuzzy (substring match)** — `normalizeCategory`, `normalizeDelivery`. Use for UNTRUSTED inputs (AI responses, legacy DB rows, report bodies). API server uses these in `parseVerdict` (AI), `formatScan`/`formatReport` (read), and the report POST handler.
- **Keyword taxonomy** — `CATEGORY_KEYWORDS` (per-category lowercased substring markers) and `keywordsFor(category)` helper. Single source of truth for the intel matcher; tweak keywords here to adjust matching without touching server code.
- **Display** — `CATEGORY_LABEL`, `CATEGORY_DESCRIPTION`, `DELIVERY_LABEL`.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
