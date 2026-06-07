import { useState, type KeyboardEvent } from "react";
import { useCreateThreatReport, type ThreatReport } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  FileSearch,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  Target,
  Flag,
  Brain,
  Zap,
  ClipboardList,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { CATEGORY_LABEL } from "@workspace/intelligence";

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

function Section({
  icon: Icon,
  title,
  children,
  defaultOpen = true,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-card hover:bg-accent/30 transition-colors text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {open && <div className="px-4 py-3 bg-background">{children}</div>}
    </div>
  );
}

function StringList({ items, colored }: { items: string[]; colored?: boolean }) {
  if (!items.length) return <p className="text-sm text-muted-foreground italic">None detected.</p>;
  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-foreground">
          <span
            className={`mt-1 h-1.5 w-1.5 rounded-full shrink-0 ${colored ? "bg-red-400" : "bg-primary"}`}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function ReportResult({ report }: { report: ThreatReport }) {
  const meta = VERDICT_META[report.riskLevel] ?? VERDICT_META.CAUTION;
  const VIcon = meta.icon;

  return (
    <div className="space-y-4">
      <Card className={`border-2 ${meta.cardClass}`}>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <VIcon className={`h-5 w-5 ${meta.iconClass}`} />
                <Badge className={`text-xs border font-semibold ${meta.badgeClass}`}>
                  {meta.label}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {CATEGORY_LABEL[report.category]}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{report.verdict}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-2xl font-bold text-foreground">{report.confidence}%</span>
              <p className="text-xs text-muted-foreground">confidence</p>
            </div>
          </div>

          <div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${meta.barClass}`}
                style={{ width: `${report.confidence}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <Section icon={FileSearch} title="Executive Summary">
          <p className="text-sm text-foreground leading-relaxed">{report.executiveSummary}</p>
        </Section>

        <Section icon={Target} title="Attacker Goal">
          <p className="text-sm text-foreground leading-relaxed">{report.attackerGoal}</p>
        </Section>

        {report.threatTypes.length > 0 && (
          <Section icon={ShieldAlert} title="Threat Types">
            <div className="flex flex-wrap gap-2">
              {report.threatTypes.map((t, i) => (
                <Badge key={i} variant="outline" className="text-xs border-border">
                  {t}
                </Badge>
              ))}
            </div>
          </Section>
        )}

        <Section icon={Flag} title="Red Flags" defaultOpen>
          <StringList items={report.redFlags} colored />
        </Section>

        {report.manipulationTactics.length > 0 && (
          <Section icon={Brain} title="Manipulation Tactics">
            <div className="flex flex-wrap gap-2">
              {report.manipulationTactics.map((t, i) => (
                <Badge
                  key={i}
                  className="text-xs bg-orange-500/10 text-orange-300 border border-orange-500/30"
                >
                  {t}
                </Badge>
              ))}
            </div>
          </Section>
        )}

        <Section icon={Zap} title="Immediate Actions" defaultOpen>
          <ol className="space-y-2">
            {report.immediateActions.map((action, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-foreground">
                <span className="shrink-0 h-5 w-5 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                {action}
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
}

export default function ThreatReportPage() {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { mutate: generateReport, data: report, isPending, reset } = useCreateThreatReport();

  const handleGenerate = () => {
    setError(null);
    const trimmed = content.trim();
    if (!trimmed) {
      setError("Please paste the suspicious content you want to analyze.");
      return;
    }
    generateReport(
      { data: { content: trimmed } },
      {
        onError: () => {
          setError("Could not generate the report. Please try again in a moment.");
        },
      },
    );
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleGenerate();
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
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3">
          Threat Report
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Paste any suspicious content for a deep AI threat intelligence report — red flags, attacker goals, and step-by-step actions.
        </p>
      </div>

      {!report ? (
        <Card className="border-border bg-card">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Paste a suspicious link, SMS, WhatsApp message, email, or any text…"
                className="min-h-[180px] resize-none bg-background border-border text-foreground placeholder:text-muted-foreground text-sm"
                disabled={isPending}
              />
              {error && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                <kbd className="px-1 py-0.5 rounded border border-border text-xs">⌘</kbd>
                {" "}+{" "}
                <kbd className="px-1 py-0.5 rounded border border-border text-xs">Enter</kbd>
                {" "}to generate
              </p>
              <Button
                onClick={handleGenerate}
                disabled={isPending || !content.trim()}
                className="gap-2"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <ClipboardList className="h-4 w-4" />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleNew} className="gap-2">
              <FileSearch className="h-4 w-4" />
              New Report
            </Button>
          </div>
          <ReportResult report={report} />
        </div>
      )}
    </div>
  );
}
