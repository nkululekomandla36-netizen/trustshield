import { Link, useLocation } from "wouter";
import { Shield, ScanLine, History, Siren, BookOpen, ClipboardList } from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navigation = [
    { name: "Scan", href: "/scan", icon: ScanLine },
    { name: "Alerts", href: "/alerts", icon: Siren },
    { name: "Report", href: "/threat-report", icon: ClipboardList },
    { name: "Learn", href: "/learn", icon: BookOpen },
    { name: "History", href: "/history", icon: History },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <Link href="/scan">
              <div className="flex items-center cursor-pointer">
                <Shield className="h-6 w-6 text-primary mr-2.5" />
                <span className="text-lg font-bold text-foreground tracking-tight">TrustShield</span>
              </div>
            </Link>

            <nav className="flex items-center gap-1">
              {navigation.map((item) => {
                const isActive = location === item.href || (item.href === "/scan" && location === "/");
                return (
                  <Link key={item.name} href={item.href}>
                    <div
                      className={`flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      <span className="hidden sm:inline">{item.name}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-20">
        {children}
      </main>
    </div>
  );
}
