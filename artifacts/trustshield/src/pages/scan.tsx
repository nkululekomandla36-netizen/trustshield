import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateScan, getGetScanHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { SecurityScore } from "@/components/security-score";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Link2,
  MessageSquare,
  Loader2,
  Lightbulb,
  AlertCircle,
} from "lucide-react";

type ScanType = "link" | "message";

const VERDICT_META = {
  SAFE: {
    label: "Safe",
    icon: ShieldCheck,
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    cardClass: "border-emerald-500/40 bg-emerald-500/5",
    iconClass: "text-emerald-400",
    barClass: "bg-emerald-400",
  },
  CAUTION: {
    label: "Caution",
    icon: AlertTriangle,
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    cardClass: "border-amber-500/40 bg-amber-500/5",
    iconClass: "text-amber-400",
    barClass: "bg-amber-400",
  },
  HIGH_RISK: {
    label: "High Risk",
    icon: ShieldAlert,
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/30",
    cardClass: "border-red-500/40 bg-red-500/5",
    iconClass: "text-red-400",
    barClass: "bg-red-400",
  },
} as const;

export default function ScanPage() {
  const [type, setType] = useState<ScanType>("link");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { mutate, data: result, isPending, reset } = useCreateScan();

  const handleScan = () => {
    setError(null);
    if (!content.trim()) {
      setError("Please paste a link or message to scan.");
      return;
    }
    mutate(
      { data: { type, content: content.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetScanHistoryQueryKey() });
        },
        onError: () => {
          setError("Could not complete the scan. Please try again in a moment.");
        },
      }
    );
  };

  const handleNew = () => {
    setContent("");
    setError(null);
    reset();
  };

  const placeholder =
    type === "link"
      ? "https://example.com/verify-account..."
      : "Paste the SMS, WhatsApp, or email message you want to check...";

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3" data-testid="text-page-title">
          Is it a scam?
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Paste any suspicious link or message and let AI check it for phishing, fraud, and scams in seconds.
        </p>
      </div>

      <SecurityScore />

      <Card className="border-border bg-card">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex gap-2 p-1 bg-muted/50 rounded-lg">
            <button
              type="button"
              onClick={() => setType("link")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-colors ${
                type === "link"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="button-tab-link"
            >
              <Link2 className="h-4 w-4" />
              Link
            </button>
            <button
              type="button"
              onClick={() => setType("message")}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-colors ${
                type === "message"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="button-tab-message"
            >
              <MessageSquare className="h-4 w-4" />
              Message
            </button>
          </div>

          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className="min-h-[140px] resize-none text-base"
            disabled={isPending}
            data-testid="input-scan-content"
          />

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-red-500/10 border border-red-500/30 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleScan}
              disabled={isPending || !content.trim()}
              size="lg"
              className="flex-1"
              data-testid="button-scan"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>Scan now</>
              )}
            </Button>
            {result && !isPending && (
              <Button onClick={handleNew} variant="outline" size="lg" data-testid="button-new-scan">
                New scan
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {result && !isPending && <VerdictResult scan={result} />}
    </div>
  );
}

function VerdictResult({ scan }: { scan: { verdict: string; confidence: number; summary: string; advice: string; threats: string[] } }) {
  const verdict = (VERDICT_META[scan.verdict as keyof typeof VERDICT_META] ?? VERDICT_META.CAUTION);
  const Icon = verdict.icon;

  return (
    <Card className={`${verdict.cardClass} border-2`} data-testid="card-verdict">
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className={`flex-shrink-0 p-3 rounded-full bg-background/40 ${verdict.iconClass}`}>
            <Icon className="h-7 w-7" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge className={`${verdict.badgeClass} border text-sm font-semibold px-2.5 py-0.5`} data-testid="badge-verdict">
                {verdict.label}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {scan.confidence}% confidence
              </span>
            </div>
            <p className="text-base text-foreground font-medium leading-snug" data-testid="text-summary">
              {scan.summary}
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Confidence</span>
            <span className="font-mono">{scan.confidence}%</span>
          </div>
          <div className="h-1.5 bg-background/40 rounded-full overflow-hidden">
            <div
              className={`h-full ${verdict.barClass} transition-all duration-500`}
              style={{ width: `${scan.confidence}%` }}
            />
          </div>
        </div>

        {scan.threats && scan.threats.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Red flags detected
            </h3>
            <div className="flex flex-wrap gap-2">
              {scan.threats.map((threat, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="border-border bg-background/40 text-foreground font-normal"
                  data-testid={`badge-threat-${i}`}
                >
                  {threat}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-start gap-3 p-4 rounded-lg bg-background/40 border border-border">
          <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">What to do</h3>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-advice">
              {scan.advice}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
