import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Siren, ShieldAlert, AlertTriangle } from "lucide-react";

type Risk = "HIGH" | "MEDIUM";

interface Alert {
  type: string;
  title: string;
  description: string;
  risk: Risk;
}

const ALERTS: Alert[] = [
  {
    type: "PHISHING",
    title: "FNB Fake Login Alert",
    description: "Fake FNB links asking users to verify their accounts and enter banking login details.",
    risk: "HIGH",
  },
  {
    type: "SCAM",
    title: "MTN WhatsApp Giveaway",
    description: "Messages claiming you won money or airtime, asking for your banking details and ID number.",
    risk: "HIGH",
  },
  {
    type: "FRAUD",
    title: "SARS Refund Scam",
    description: "Emails requesting your OTP or banking details to release a tax refund. SARS will never ask for this.",
    risk: "HIGH",
  },
  {
    type: "JOB",
    title: "Work From Home Scam",
    description: "Fake job offers asking for an upfront registration or training fee before you can start.",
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

export default function AlertsPage() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-red-500/10 mb-4">
          <Siren className="h-7 w-7 text-red-400" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3" data-testid="text-page-title">
          Scam Alerts
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          The latest scams targeting people right now. Know what to watch for.
        </p>
      </div>

      <div className="space-y-3">
        {ALERTS.map((alert, i) => {
          const risk = RISK_META[alert.risk];
          const Icon = alert.risk === "HIGH" ? ShieldAlert : AlertTriangle;

          return (
            <Card key={i} className="border-border bg-card hover-elevate" data-testid={`card-alert-${i}`}>
              <CardContent className="p-5 flex items-start gap-4">
                <div className={`flex-shrink-0 p-2.5 rounded-full bg-background/40 ${risk.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground" data-testid={`text-alert-title-${i}`}>
                      {alert.title}
                    </h2>
                    <Badge className={`${risk.badgeClass} border text-xs font-semibold px-2 py-0.5`}>
                      {risk.label}
                    </Badge>
                  </div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                    {alert.type}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {alert.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
