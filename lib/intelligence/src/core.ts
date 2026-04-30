export type IntelItem = {
  type: string;
  count: number;
  previousCount?: number;
};

export type RisingItem = {
  type: string;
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

const format = (type: string) =>
  type
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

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
    const name = format(topTrend.type);

    if (topTrend.count >= HOT_THRESHOLD) {
      insight = `${name} is experiencing a MAJOR spike — avoid interactions.`;
    } else {
      insight = `${name} is currently the most active scam pattern.`;
    }
  }

  if (topRising && topRising.change > 50) {
    const name = format(topRising.type);
    insight = `${name} is rapidly increasing (+${topRising.change}%) — emerging threat detected.`;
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
