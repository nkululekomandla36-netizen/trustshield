import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import ScanPage from "@/pages/scan";
import HistoryPage from "@/pages/history";
import AlertsPage from "@/pages/alerts";
import LearnPage from "@/pages/learn";
import ThreatReportPage from "@/pages/threat-report";

const queryClient = new QueryClient();

const SESSION_ALERT_KEY = "trustshield_alert_shown";

function PushAlert() {
  const { toast } = useToast();

  useEffect(() => {
    if (sessionStorage.getItem(SESSION_ALERT_KEY)) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(SESSION_ALERT_KEY, "1");
      toast({
        title: "🚨 New scam alert",
        description: "Fake MTN giveaway messages are spreading right now. Check the Alerts page to learn more.",
      });
    }, 5000);

    return () => clearTimeout(timer);
  }, [toast]);

  return null;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/">
          <Redirect to="/scan" />
        </Route>
        <Route path="/scan" component={ScanPage} />
        <Route path="/alerts" component={AlertsPage} />
        <Route path="/threat-report" component={ThreatReportPage} />
        <Route path="/learn" component={LearnPage} />
        <Route path="/history" component={HistoryPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <PushAlert />
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
