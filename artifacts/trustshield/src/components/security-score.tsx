import { useGetScanHistory } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";

interface Scan {
  verdict: string;
}

function calculateScore(scans: Scan[]): number {
  let score = 50;
  scans.forEach((s) => {
    if (s.verdict === "CRITICAL") score -= 25;
    else if (s.verdict === "HIGH_RISK") score -= 15;
    else if (s.verdict === "CAUTION") score -= 5;
    else if (s.verdict === "SAFE") score += 2;
  });
  return Math.max(0, Math.min(100, score));
}

function getStatus(score: number) {
  if (score >= 80) {
    return {
      label: "Strong",
      icon: ShieldCheck,
      color: "text-emerald-400",
      bar: "bg-emerald-400",
      bg: "bg-emerald-500/5 border-emerald-500/30",
      message: "You're scanning carefully and staying protected.",
    };
  }
  if (score >= 50) {
    return {
      label: "Watchful",
      icon: Shield,
      color: "text-amber-400",
      bar: "bg-amber-400",
      bg: "bg-amber-500/5 border-amber-500/30",
      message: "Stay alert — keep checking suspicious messages.",
    };
  }
  return {
    label: "At Risk",
    icon: ShieldAlert,
    color: "text-red-400",
    bar: "bg-red-400",
    bg: "bg-red-500/5 border-red-500/30",
    message: "You've encountered many threats. Be extra careful.",
  };
}

export function SecurityScore() {
  const { data, isLoading } = useGetScanHistory();

  if (isLoading || !data) {
    return null;
  }

  const score = calculateScore(data);
  const meta = getStatus(score);
  const Icon = meta.icon;

  return (
    <Card className={`border ${meta.bg}`} data-testid="card-security-score">
      <CardContent className="p-5">
        <div className="flex items-center gap-4">
          <div className={`flex-shrink-0 p-2.5 rounded-full bg-background/40 ${meta.color}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Security Score
              </span>
              <span className={`text-xs font-semibold ${meta.color}`} data-testid="text-score-status">
                {meta.label}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-2">
              <span className="text-2xl font-bold text-foreground tabular-nums" data-testid="text-score-value">
                {score}
              </span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <div className="h-1.5 bg-background/40 rounded-full overflow-hidden">
              <div
                className={`h-full ${meta.bar} transition-all duration-500`}
                style={{ width: `${score}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">{meta.message}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
