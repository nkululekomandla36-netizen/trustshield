import { useMemo, useState } from "react";
import { useGetReports } from "@workspace/api-client-react";
import {
  SCAM_CATEGORIES,
  CATEGORY_LABEL,
  type ScamCategory,
} from "@workspace/intelligence";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Siren,
  ShieldAlert,
  AlertTriangle,
  Users,
  Link2,
  MessageSquare,
} from "lucide-react";

type Risk = "HIGH" | "MEDIUM";

interface CuratedAlert {
  category: ScamCategory;
  title: string;
  description: string;
  risk: Risk;
}

const CURATED_ALERTS: CuratedAlert[] = [
  {
    category: "PHISHING",
    title: "FNB Fake Login Alert",
    description:
      "Fake FNB links asking users to verify their accounts and enter banking login details.",
    risk: "HIGH",
  },
  {
    category: "GIVEAWAY_SCAM",
    title: "MTN WhatsApp Giveaway",
    description:
      "Messages claiming you won money or airtime, asking for your banking details and ID number.",
    risk: "HIGH",
  },
  {
    category: "FRAUD",
    title: "SARS Refund Scam",
    description:
      "Emails requesting your OTP or banking details to release a tax refund. SARS will never ask for this.",
    risk: "HIGH",
  },
  {
    category: "JOB_SCAM",
    title: "Work From Home Scam",
    description:
      "Fake job offers asking for an upfront registration or training fee before you can start.",
    risk: "MEDIUM",
  },
  {
    category: "FAKE_SUPPORT",
    title: "Fake Meta / Facebook Support",
    description:
      "Messages claiming your Facebook page violated policy, with a link to 'appeal' that steals your login.",
    risk: "HIGH",
  },
  {
    category: "CRYPTO_SCAM",
    title: "Crypto 'Guaranteed Returns'",
    description:
      "Telegram or WhatsApp invites to private trading groups promising guaranteed returns or doubling your coins.",
    risk: "HIGH",
  },
  {
    category: "ROMANCE_SCAM",
    title: "Online Dating Money Request",
    description:
      "A stranger you've never met building affection over weeks, then asking for gift cards, a plane ticket, or emergency funds.",
    risk: "HIGH",
  },
  {
    category: "AI_IMPERSONATION",
    title: "'Mom, I lost my phone' Scam",
    description:
      "A text from an unknown number claiming to be a family member who lost their phone — often followed by a money request. May use AI-cloned voice on calls.",
    risk: "HIGH",
  },
  {
    category: "BUSINESS_PARTNERSHIP",
    title: "Fake Brand Collab Offer",
    description:
      "Emails or DMs offering a paid partnership but asking for your banking details upfront 'to receive payment'.",
    risk: "MEDIUM",
  },
  {
    category: "MOBILE_MONEY_SCAM",
    title: "EcoCash / M-Pesa Reversal Scam",
    description:
      "A message claiming money was sent to you by mistake, asking you to 'reverse' it or share your mobile money PIN.",
    risk: "HIGH",
  },
  {
    category: "GRANT_SCAM",
    title: "Fake SASSA / NSFAS Approval",
    description:
      "Texts saying your SASSA grant or NSFAS allowance is approved, asking for a fee or your banking details to release it.",
    risk: "HIGH",
  },
  {
    category: "ADVANCE_FEE_SCAM",
    title: "419 Inheritance / Funds Release",
    description:
      "Messages promising a large inheritance or lottery payout if you first pay a small 'clearance' or 'transfer' fee.",
    risk: "HIGH",
  },
  {
    category: "SIM_SWAP",
    title: "SIM Swap Attack",
    description:
      "Scammers impersonate you at a network store to port your number to a new SIM, then intercept your bank OTPs.",
    risk: "HIGH",
  },
  {
    category: "WHATSAPP_HIJACK",
    title: "WhatsApp OTP Hijack",
    description:
      "Someone asks you to 'forward the 6-digit code' WhatsApp just sent you — this hands over full control of your account.",
    risk: "HIGH",
  },
  {
    category: "ELECTRICITY_SCAM",
    title: "Fake Eskom Electricity Tokens",
    description:
      "Messages selling free or discounted electricity tokens, often exploiting load-shedding frustration to steal payment.",
    risk: "MEDIUM",
  },
  {
    category: "SHOPPING_FRAUD",
    title: "Online Shopping Deposit Scam",
    description:
      "Fake sellers on Facebook Marketplace or Gumtree ask for a deposit to 'hold' an item, then disappear.",
    risk: "MEDIUM",
  },
  {
    category: "PARCEL_SCAM",
    title: "Fake DHL / Post Office Fee",
    description:
      "A message claims your parcel is held at customs and demands a small 'clearance fee' before delivery.",
    risk: "MEDIUM",
  },
];

const RISK_META: Record<Risk, { label: string; badgeClass: string; iconClass: string }> = {
  HIGH: {
    label: "High Risk",
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/30",
    iconClass: "text-red-400",
  },
  MEDIUM: {
    label: "Medium Risk",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    iconClass: "text-amber-400",
  },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

type CategoryFilter = "ALL" | ScamCategory;

export default function AlertsPage() {
  const { data: reports = [] } = useGetReports();
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const filteredAlerts = useMemo(
    () =>
      filter === "ALL"
        ? CURATED_ALERTS
        : CURATED_ALERTS.filter((a) => a.category === filter),
    [filter],
  );
  const filteredReports = useMemo(
    () => (filter === "ALL" ? reports : reports.filter((r) => r.category === filter)),
    [filter, reports],
  );

  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 mb-4">
          <Siren className="h-7 w-7 text-red-400" />
        </div>
        <h1
          className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3"
          data-testid="text-page-title"
        >
          Scam Alerts
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          The latest scams targeting people right now. Know what to watch for.
        </p>
      </div>

      <div
        className="flex flex-wrap gap-1.5 justify-center"
        role="tablist"
        aria-label="Filter alerts by category"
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

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Trending threats
        </h2>
        {filteredAlerts.length === 0 ? (
          <Card className="border-dashed">
            <CardContent
              className="py-8 text-center text-sm text-muted-foreground"
              data-testid="empty-alerts"
            >
              No curated alerts in this category yet.
            </CardContent>
          </Card>
        ) : (
          filteredAlerts.map((alert, i) => {
            const risk = RISK_META[alert.risk];
            const Icon = alert.risk === "HIGH" ? ShieldAlert : AlertTriangle;

            return (
              <Card
                key={`${alert.category}-${i}`}
                className="border-border bg-card hover-elevate"
                data-testid={`card-alert-${i}`}
              >
                <CardContent className="p-5 flex items-start gap-4">
                  <div
                    className={`flex-shrink-0 p-2.5 rounded-full bg-background/40 ${risk.iconClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className="text-base font-semibold text-foreground"
                        data-testid={`text-alert-title-${i}`}
                      >
                        {alert.title}
                      </h3>
                      <Badge
                        className={`${risk.badgeClass} border text-xs font-semibold px-2 py-0.5`}
                      >
                        {risk.label}
                      </Badge>
                    </div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      {CATEGORY_LABEL[alert.category]}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Reported by users {filteredReports.length > 0 && `(${filteredReports.length})`}
          </h2>
        </div>

        {filteredReports.length === 0 ? (
          <Card className="border-border bg-card border-dashed">
            <CardContent className="p-6 text-center">
              <p className="text-sm text-muted-foreground">
                {filter === "ALL"
                  ? "No community reports yet. After scanning a suspicious item, tap "
                  : "No community reports in this category yet. After scanning a suspicious item, tap "}
                <span className="text-foreground font-medium">Report this scam</span> to share it
                here and protect others.
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredReports.map((report, i) => {
            const TypeIcon = report.delivery === "LINK" ? Link2 : MessageSquare;
            return (
              <Card
                key={report.id}
                className="border-border bg-card"
                data-testid={`card-report-${i}`}
              >
                <CardContent className="p-5 flex items-start gap-4">
                  <div className="flex-shrink-0 p-2.5 rounded-full bg-background/40 text-red-400">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-border bg-background/40 text-xs"
                      >
                        {CATEGORY_LABEL[report.category]}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-border bg-background/40 text-xs gap-1"
                      >
                        <TypeIcon className="h-3 w-3" />
                        {report.delivery.toLowerCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {timeAgo(report.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed break-all line-clamp-3">
                      {report.content}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </section>
    </div>
  );
}
