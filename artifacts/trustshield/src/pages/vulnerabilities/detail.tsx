import { useRoute } from "wouter";
import { 
  useGetVulnerability,
  getGetVulnerabilityQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function VulnerabilityDetail() {
  const [, params] = useRoute("/vulnerabilities/:id");
  const id = parseInt(params?.id || "0", 10);

  const { data: vuln, isLoading } = useGetVulnerability(id, {
    query: { 
      queryKey: getGetVulnerabilityQueryKey(id),
      enabled: !!id
    }
  });

  if (isLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-32 w-full" /></div>;
  }

  if (!vuln) {
    return <div className="p-8 text-center">Vulnerability not found.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold tracking-tight">{vuln.title}</h1>
          {vuln.cveId && <Badge variant="secondary" className="font-mono">{vuln.cveId}</Badge>}
        </div>
        <p className="text-muted-foreground">Vulnerability ID: {vuln.id}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Description</h4>
                <p className="text-sm leading-relaxed">{vuln.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Affected System</h4>
                  <p className="text-sm">{vuln.affectedSystem}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Remediation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {vuln.remediation || "No remediation provided yet."}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status & Attributes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Severity</span>
                <Badge variant="outline" className={
                  vuln.severity === 'critical' ? 'border-destructive text-destructive' :
                  vuln.severity === 'high' ? 'border-orange-500 text-orange-500' :
                  vuln.severity === 'medium' ? 'border-yellow-500 text-yellow-500' :
                  'border-blue-500 text-blue-500'
                }>
                  {vuln.severity}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">CVSS Score</span>
                <span className="font-mono text-sm font-medium">{vuln.cvssScore ? vuln.cvssScore.toFixed(1) : "N/A"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={vuln.status === 'open' ? 'destructive' : vuln.status === 'in_progress' ? 'secondary' : 'outline'}>
                  {vuln.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Discovered At</span>
                  <span className="text-sm">{new Date(vuln.discoveredAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Last Updated</span>
                  <span className="text-sm">{new Date(vuln.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
