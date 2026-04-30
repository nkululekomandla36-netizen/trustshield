import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, KeyRound, Link2, Sparkles, PhoneCall, Mail, UserX } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Article {
  title: string;
  desc: string;
  icon: LucideIcon;
}

const ARTICLES: Article[] = [
  {
    title: "Never share your OTP",
    desc: "Banks, SARS, and delivery services will never ask for your one-time PIN. Anyone asking for it is a scammer.",
    icon: KeyRound,
  },
  {
    title: "Check links carefully",
    desc: "Fake links are designed to look real: g00gle.com, paypa1.com, fnb-secure.xyz. Hover before you tap and look for the real domain.",
    icon: Link2,
  },
  {
    title: "Too good to be true = scam",
    desc: "Winning prize money you never entered, free iPhones, or guaranteed investments are always fake. No exceptions.",
    icon: Sparkles,
  },
  {
    title: "Call official numbers directly",
    desc: "If a message claims to be from your bank or a brand, hang up and call the number on the back of your card or the official website.",
    icon: PhoneCall,
  },
  {
    title: "Watch for urgency and fear",
    desc: "Scammers create panic — \"your account will be closed\", \"act in 1 hour\". Slow down. A real company gives you time.",
    icon: Mail,
  },
  {
    title: "Never send money to strangers",
    desc: "Romance scams, fake job recruiters, and \"investment mentors\" all end the same way. If you've never met them, don't pay them.",
    icon: UserX,
  },
];

export default function LearnPage() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 mb-4">
          <BookOpen className="h-7 w-7 text-primary" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3" data-testid="text-page-title">
          Learn protection
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Simple rules that stop most scams before they start.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {ARTICLES.map((article, i) => {
          const Icon = article.icon;
          return (
            <Card key={i} className="border-border bg-card hover-elevate" data-testid={`card-article-${i}`}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 p-2 rounded-md bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-base font-semibold text-foreground" data-testid={`text-article-title-${i}`}>
                    {article.title}
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {article.desc}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
