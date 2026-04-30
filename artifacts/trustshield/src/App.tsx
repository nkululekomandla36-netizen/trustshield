import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

// Pages
import Dashboard from "@/pages/dashboard";
import ThreatsList from "@/pages/threats/index";
import ThreatDetail from "@/pages/threats/detail";
import VulnerabilitiesList from "@/pages/vulnerabilities/index";
import VulnerabilityDetail from "@/pages/vulnerabilities/detail";
import IncidentsList from "@/pages/incidents/index";
import IncidentDetail from "@/pages/incidents/detail";
import AssetsList from "@/pages/assets/index";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/">
          <Redirect to="/dashboard" />
        </Route>
        <Route path="/dashboard" component={Dashboard} />
        
        <Route path="/threats" component={ThreatsList} />
        <Route path="/threats/:id" component={ThreatDetail} />
        
        <Route path="/vulnerabilities" component={VulnerabilitiesList} />
        <Route path="/vulnerabilities/:id" component={VulnerabilityDetail} />
        
        <Route path="/incidents" component={IncidentsList} />
        <Route path="/incidents/:id" component={IncidentDetail} />
        
        <Route path="/assets" component={AssetsList} />
        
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
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
