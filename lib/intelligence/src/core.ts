import type { ScamCategory } from "./taxonomy";
import { CATEGORY_LABEL } from "./taxonomy";

export type IntelItem = {
  category: ScamCategory;
  count: number;
};

export type RisingItem = {
  category: ScamCategory;
  current: number;
  previous: number;
  change: number;
};

export type UnifiedIntel = {
  trending: IntelItem[];
  rising: RisingItem[];
  topTrend: IntelItem | null;
  topRising: RisingItem | null;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  insight: string;
  urgency: "NORMAL" | "WARNING" | "CRITICAL";
};

export const HOT_THRESHOLD = 10;

export function buildUnifiedIntel(
  trending: IntelItem[] = [],
  rising: RisingItem[] = [],
): UnifiedIntel {
  const topTrend = trending[0] ?? null;
  const topRising = rising[0] ?? null;

  const hotCount = trending.reduce((sum, item) => sum + item.count, 0);

  let riskLevel: UnifiedIntel["riskLevel"] = "LOW";
  if (hotCount > 20) riskLevel = "HIGH";
  else if (hotCount > 8) riskLevel = "MEDIUM";

  let urgency: UnifiedIntel["urgency"] = "NORMAL";

  if ((topRising && topRising.change > 100) || hotCount > 15) {
    urgency = "CRITICAL";
  } else if ((topRising && topRising.change > 50) || hotCount > 8) {
    urgency = "WARNING";
  }

  let insight = "Collecting intelligence...";

  if (topTrend) {
    const name = CATEGORY_LABEL[topTrend.category];

    if (topTrend.count >= HOT_THRESHOLD) {
      insight = `${name} scams are seeing a MAJOR spike — avoid interactions.`;
    } else {
      insight = `${name} is currently the most active scam pattern.`;
    }
  }

  if (topRising && topRising.change > 50) {
    const name = CATEGORY_LABEL[topRising.category];
    insight = `${name} scams are rapidly increasing (+${topRising.change}%) — emerging threat detected.`;
  }

  return {
    trending,
    rising,
    topTrend,
    topRising,
    riskLevel,
    insight,
    urgency,
  };
}
