---
name: African-context scam categories & normalizer precedence
description: Why MOBILE_MONEY/GRANT/ADVANCE_FEE categories must be matched before the generic FRAUD bucket in normalizeCategory, and the multi-surface checklist for adding any ScamCategory.
---

# African-context scam categories

TrustShield's `ScamCategory` includes three African-context buckets: `MOBILE_MONEY_SCAM`
(M-Pesa/EcoCash/Airtel Money/MoMo), `GRANT_SCAM` (SASSA/NSFAS/bursary), and
`ADVANCE_FEE_SCAM` (419/inheritance/next-of-kin). User is in a South African context and
explicitly wanted these as first-class categories flowing through prompt + filters + alerts,
not just a prompt tweak.

## Normalizer precedence rule (the non-obvious part)

In `lib/intelligence/src/normalize.ts`, these three buckets MUST be checked BEFORE the generic
`if (t.includes("fraud"))` line.

**Why:** AI returns free-form labels like `"mobile money fraud"`, `"grant fraud"`, `"419 fraud"`
— all contain the substring `"fraud"`, so if the generic FRAUD check ran first they'd all
collapse into FRAUD and the specific category would never surface. Each specific bucket also
needs its own explicit `"... fraud"` token (e.g. `"grant fraud"`) because the brand markers
alone (sassa/nsfas/bursary) won't catch a bare `"grant fraud"` label.

**How to apply:** when adding any category whose AI label could contain a more-generic
category's keyword, place its check above the generic one and add the `"<thing> fraud"`/scam
variants. Verify with Node 24 type-stripping: `node --experimental-strip-types` on a script
importing `normalizeCategory` from the src `.ts` directly (normalize.ts only `import type`s
from taxonomy, so stripping works with no build step). lib/intelligence has NO vitest harness.

## Multi-surface checklist for adding a ScamCategory (ONE STANDARD)

A new category must be added to ALL of these or something silently breaks:
1. `lib/intelligence/src/taxonomy.ts` — type union, `SCAM_CATEGORIES`, `CATEGORY_LABEL`,
   `CATEGORY_DESCRIPTION`, `CATEGORY_KEYWORDS` (all are exhaustive `Record<ScamCategory,...>`).
2. `lib/intelligence/src/normalize.ts` — fuzzy `normalizeCategory` bucket (mind precedence above).
3. `lib/api-spec/openapi.yaml` — `ScamCategory` enum, then run
   `pnpm --filter @workspace/api-spec run codegen` to regen client + Zod (the `/reports` POST
   edge is STRICT Zod and rejects anything not in the enum).
4. `artifacts/api-server/src/routes/scan.ts` — AI prompt category list + message "Look for" line.
5. `artifacts/trustshield-mobile/app/(tabs)/intel.tsx` — `CATEGORY_ICON` (exhaustive Feather map).
6. Curated alerts arrays in BOTH `artifacts/trustshield-mobile/app/(tabs)/alerts.tsx` and
   `artifacts/trustshield/src/pages/alerts.tsx` (filter chips derive dynamically, but alerts list
   is hand-curated one-per-category).

No DB migration needed — `category` is a free-text column normalized on read.
