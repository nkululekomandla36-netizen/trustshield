import { useMemo, useState, type KeyboardEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateScan,
  useCreateReport,
  getGetScanHistoryQueryKey,
  getGetReportsQueryKey,
  type ScanResponse,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { SecurityScore } from "@/components/security-score";
import { detectDelivery, findRedFlags, type DeliveryType } from "@/lib/scam-detect";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Link2,
  MessageSquare,
  Loader2,
  Lightbulb,
  AlertCircle,
  Flag,
  Heart,
  Check,
} from "lucide-react";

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
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    cardClass: "border-orange-500/40 bg-orange-500/5",
    iconClass: "text-orange-400",
    barClass: "bg-orange-400",
  },
  CRITICAL: {
    label: "Critical",
    icon: ShieldAlert,
    badgeClass: "bg-red-500/20 text-red-200 border-red-500/40",
    cardClass: "border-red-500/60 bg-red-500/10",
    iconClass: "text-red-400",
    barClass: "bg-red-500",
  },
} as const;

const FAMILY_MESSAGE =
  "⚠ Be careful of scams. Never share your OTP or banking details with anyone — banks will never ask. If you're unsure about a link or message, check it with TrustShield before tapping or replying. ❤";

export default function ScanPage() {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { mutate: scan, data: result, isPending, reset } = useCreateScan();

  const detectedDelivery: DeliveryType = useMemo(
    () => (content.trim() ? detectDelivery(content) : "MESSAGE"),
    [content],
  );
  const redFlags = useMemo(
    () => (content.trim().length > 5 ? findRedFlags(content) : []),
    [content],
  );

  const handleScan = () => {
    setError(null);
    const trimmed = content.trim();
    if (!trimmed) {
      setError("Please paste a link or message to scan.");
      return;
    }
    const delivery = detectDelivery(trimmed);
    scan(
      { data: { delivery, content: trimmed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetScanHistoryQueryKey() });
        },
        onError: () => {
          setError("Could not complete the scan. Please try again in a moment.");
        },
      },
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleScan();
    }
  };

  const handleNew = () => {
    setContent("");
    setError(null);
    reset();
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1
          className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3"
          data-testid="text-page-title"
        >
          Is it a scam?
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Paste any suspicious link or message and let AI check it for phishing, fraud, and scams in seconds.
        </p>
      </div>

      <SecurityScore />

      <Card className="border-border bg-card">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="relative">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste a link, SMS, WhatsApp, or email message…"
              className="min-h-[140px] resize-none text-base pr-32"
              disabled={isPending}
              data-testid="input-scan-content"
            />
            {content.trim() && (
              <Badge
                variant="outline"
                className="absolute top-3 right-3 bg-background/80 border-border text-xs gap-1.5"
                data-testid="badge-detected-type"
              >
                {detectedDelivery === "LINK" ? (
                  <>
                    <Link2 className="h-3 w-3" /> Link detected
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-3 w-3" /> Message detected
                  </>
                )}
              </Badge>
            )}
          </div>

          {redFlags.length > 0 && !result && (
            <div
              className="flex items-start gap-2 p-3 rounded-md bg-amber-500/10 border border-amber-500/30 text-sm text-amber-200"
              data-testid="warning-red-flags"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Common scam patterns detected</p>
                <p className="text-amber-200/80 text-xs mt-0.5">
                  Suspicious words: {redFlags.join(", ")}
                </p>
              </div>
            </div>
          )}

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
                  Analyzing…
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
          <p className="text-xs text-muted-foreground text-center">
            Tip: press <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground/80 font-mono text-[10px]">⌘ Enter</kbd> to scan instantly
          </p>
        </CardContent>
      </Card>

      {result && !isPending && (
        <VerdictResult
          scan={result}
          onReport={() => {
            queryClient.invalidateQueries({ queryKey: getGetReportsQueryKey() });
          }}
          onShareFamily={() => {
            void navigator.clipboard.writeText(FAMILY_MESSAGE);
            toast({
              title: "Message copied",
              description: "Paste it in WhatsApp or SMS to protect your family.",
            });
          }}
        />
      )}

      {!result && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void navigator.clipboard.writeText(FAMILY_MESSAGE);
              toast({
                title: "Message copied",
                description: "Paste it in WhatsApp or SMS to protect your family.",
              });
            }}
            data-testid="button-protect-family"
            className="gap-2"
          >
            <Heart className="h-4 w-4 text-pink-400" />
            Protect family — copy a warning to share
          </Button>
        </div>
      )}
    </div>
  );
}

function VerdictResult({
  scan,
  onReport,
  onShareFamily,
}: {
  scan: ScanResponse & { delivery: DeliveryType };
  onReport: () => void;
  onShareFamily: () => void;
}) {
  const verdict = VERDICT_META[scan.verdict as keyof typeof VERDICT_META] ?? VERDICT_META.CAUTION;
  const Icon = verdict.icon;
  const { toast } = useToast();
  const [reported, setReported] = useState(false);

  const { mutate: report, isPending: reporting } = useCreateReport();

  const handleReport = () => {
    report(
      { data: { delivery: scan.delivery, content: scan.content } },
      {
        onSuccess: () => {
          setReported(true);
          onReport();
          toast({
            title: "Reported to protect others",
            description: "Thanks — your report is now visible on the Alerts page.",
          });
        },
        onError: () => {
          toast({
            title: "Could not submit report",
            description: "Please try again in a moment.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <Card className={`${verdict.cardClass} border-2`} data-testid="card-verdict">
      <CardContent className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-4">
          <div className={`flex-shrink-0 p-3 rounded-full bg-background/40 ${verdict.iconClass}`}>
            <Icon className="h-7 w-7" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge
                className={`${verdict.badgeClass} border text-sm font-semibold px-2.5 py-0.5`}
                data-testid="badge-verdict"
              >
                {verdict.label}
              </Badge>
              <span className="text-sm text-muted-foreground">{scan.confidence}% confidence</span>
            </div>
            <p
              className="text-base text-foreground font-medium leading-snug"
              data-testid="text-summary"
            >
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

        {scan.manipulationTactics && scan.manipulationTactics.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Manipulation tactics
            </h3>
            <div className="flex flex-wrap gap-2">
              {scan.manipulationTactics.map((tactic, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="border-purple-500/30 bg-purple-500/10 text-purple-200 font-normal"
                  data-testid={`badge-tactic-${i}`}
                >
                  {tactic}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {scan.nextSteps && scan.nextSteps.length > 0 && (
          <div className="space-y-2" data-testid="section-next-steps">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              What to do next
            </h3>
            <ul className="space-y-1.5">
              {scan.nextSteps.map((step, i) => (
                <li
                  key={i}
                  className="text-sm text-foreground/90 flex gap-2 leading-snug"
                  data-testid={`next-step-${i}`}
                >
                  <span className="text-primary mt-0.5">→</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {scan.intelligence?.message && (
          <div
            role="status"
            aria-live="polite"
            className={`p-3 rounded-lg border font-semibold ${
              scan.intelligence.level === "HIGH"
                ? "bg-red-500/10 border-red-500 text-red-100"
                : "bg-amber-500/10 border-amber-500 text-amber-100"
            }`}
            data-testid="banner-intelligence"
          >
            {scan.intelligence.message}
          </div>
        )}

        <div className="flex items-start gap-3 p-4 rounded-lg bg-background/40 border border-border">
          <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">What to do</h3>
            <p
              className="text-sm text-muted-foreground leading-relaxed"
              data-testid="text-advice"
            >
              {scan.advice}
            </p>
          </div>
        </div>

        {scan.verdict !== "SAFE" && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <Button
              onClick={handleReport}
              disabled={reporting || reported}
              variant="outline"
              className="flex-1 gap-2"
              data-testid="button-report"
            >
              {reported ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Reported
                </>
              ) : (
                <>
                  <Flag className="h-4 w-4 text-red-400" />
                  Report this scam
                </>
              )}
            </Button>
            <Button
              onClick={onShareFamily}
              variant="outline"
              className="flex-1 gap-2"
              data-testid="button-protect-family"
            >
              <Heart className="h-4 w-4 text-pink-400" />
              Protect family
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
