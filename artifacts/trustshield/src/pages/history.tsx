import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetScanHistory,
  useDeleteScan,
  useClearScanHistory,
  getGetScanHistoryQueryKey,
} from "@workspace/api-client-react";
import {
  SCAM_CATEGORIES,
  CATEGORY_LABEL,
  type ScamCategory,
} from "@workspace/intelligence";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Link2,
  MessageSquare,
  Trash2,
  History as HistoryIcon,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link } from "wouter";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const VERDICT_META: Record<string, { label: string; icon: typeof ShieldCheck; badgeClass: string; iconClass: string }> = {
  SAFE: {
    label: "Safe",
    icon: ShieldCheck,
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    iconClass: "text-emerald-400",
  },
  CAUTION: {
    label: "Caution",
    icon: AlertTriangle,
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    iconClass: "text-amber-400",
  },
  HIGH_RISK: {
    label: "High Risk",
    icon: ShieldAlert,
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    iconClass: "text-orange-400",
  },
  CRITICAL: {
    label: "Critical",
    icon: ShieldAlert,
    badgeClass: "bg-red-500/20 text-red-200 border-red-500/40",
    iconClass: "text-red-400",
  },
};

type CategoryFilter = "ALL" | ScamCategory;

export default function HistoryPage() {
  const queryClient = useQueryClient();
  const { data: history, isLoading } = useGetScanHistory();
  const { mutate: deleteScan } = useDeleteScan();
  const { mutate: clearHistory, isPending: isClearing } = useClearScanHistory();

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const filtered = useMemo(() => {
    if (!history) return [];
    if (filter === "ALL") return history;
    return history.filter((s) => s.category === filter);
  }, [history, filter]);

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = (id: number) => {
    deleteScan(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetScanHistoryQueryKey() });
        },
      }
    );
  };

  const handleClear = () => {
    clearHistory(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetScanHistoryQueryKey() });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight" data-testid="text-page-title">
            Scan history
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {history && history.length > 0
              ? `${history.length} ${history.length === 1 ? "scan" : "scans"} saved`
              : "Your scans will appear here"}
          </p>
        </div>

        {filtered.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={isClearing} data-testid="button-clear-all">
                <Trash2 className="h-4 w-4 mr-2" />
                Clear all
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear all scan history?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete all {history?.length ?? 0} saved scans. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleClear} data-testid="button-confirm-clear">
                  Clear all
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {history && history.length > 0 && (
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter by category"
          data-testid="filter-categories"
        >
          {(["ALL", ...SCAM_CATEGORIES] as CategoryFilter[]).map((cat) => {
            const active = filter === cat;
            const label = cat === "ALL" ? "All" : CATEGORY_LABEL[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                aria-pressed={active}
                data-testid={`filter-chip-${cat}`}
                className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:bg-muted"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {!history || history.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <HistoryIcon className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-base font-semibold text-foreground mb-1">No scans yet</h3>
            <p className="text-sm text-muted-foreground mb-5 max-w-xs">
              Run your first scan to start protecting yourself from scams and phishing.
            </p>
            <Link href="/scan">
              <Button data-testid="button-go-to-scan">Start scanning</Button>
            </Link>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent
            className="flex flex-col items-center justify-center py-12 text-center"
            data-testid="empty-filter"
          >
            <HistoryIcon className="h-9 w-9 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground max-w-xs">
              No scans in this category yet. Try a different filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((scan) => {
            const verdict = VERDICT_META[scan.verdict] ?? VERDICT_META.CAUTION;
            const Icon = verdict.icon;
            const TypeIcon = scan.delivery === "LINK" ? Link2 : MessageSquare;
            const isExpanded = expanded.has(scan.id);

            return (
              <Card key={scan.id} className="border-border bg-card hover:bg-card/80 transition-colors" data-testid={`card-scan-${scan.id}`}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 p-2 rounded-md bg-muted/50 ${verdict.iconClass}`}>
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <Badge className={`${verdict.badgeClass} border text-xs font-semibold`}>
                          {verdict.label}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <TypeIcon className="h-3 w-3" />
                          {scan.delivery === "LINK" ? "Link" : "Message"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {scan.confidence}%
                        </span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          {formatDate(scan.createdAt)}
                        </span>
                      </div>

                      <p className="text-sm text-foreground font-medium mb-1 line-clamp-2 break-words">
                        {scan.summary}
                      </p>

                      <p className="text-xs text-muted-foreground font-mono line-clamp-1 break-all">
                        {scan.content}
                      </p>

                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-border space-y-3">
                          {scan.threats && scan.threats.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                Red flags
                              </h4>
                              <div className="flex flex-wrap gap-1.5">
                                {scan.threats.map((threat, i) => (
                                  <Badge key={i} variant="outline" className="text-xs font-normal">
                                    {threat}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                              Advice
                            </h4>
                            <p className="text-sm text-muted-foreground leading-relaxed">{scan.advice}</p>
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                              Full content
                            </h4>
                            <p className="text-xs text-foreground font-mono break-all bg-muted/30 p-2.5 rounded">
                              {scan.content}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-1 mt-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpand(scan.id)}
                          className="h-7 px-2 text-xs"
                          data-testid={`button-expand-${scan.id}`}
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5 mr-1" /> Less
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5 mr-1" /> Details
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(scan.id)}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                          data-testid={`button-delete-${scan.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}
