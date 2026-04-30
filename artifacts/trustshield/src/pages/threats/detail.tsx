import { useRoute } from "wouter";
import { 
  useGetThreat,
  getGetThreatQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function ThreatDetail() {
  const [, params] = useRoute("/threats/:id");
  const id = parseInt(params?.id || "0", 10);

  const { data: threat, isLoading } = useGetThreat(id, {
    query: { 
      queryKey: getGetThreatQueryKey(id),
      enabled: !!id
    }
  });

  if (isLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-32 w-full" /></div>;
  }

  if (!threat) {
    return <div className="p-8 text-center">Threat not found.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{threat.title}</h1>
        <p className="text-muted-foreground">Threat ID: {threat.id}</p>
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
                <p className="text-sm leading-relaxed">{threat.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Type</h4>
                  <p className="text-sm">{threat.type}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Source</h4>
                  <p className="text-sm">{threat.source || "Unknown"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {threat.affectedAssets && threat.affectedAssets.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Affected Assets</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground">
                  {threat.affectedAssets.map((asset, i) => (
                    <li key={i}>{asset}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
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
                  threat.severity === 'critical' ? 'border-destructive text-destructive' :
                  threat.severity === 'high' ? 'border-orange-500 text-orange-500' :
                  threat.severity === 'medium' ? 'border-yellow-500 text-yellow-500' :
                  'border-blue-500 text-blue-500'
                }>
                  {threat.severity}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={threat.status === 'active' ? 'destructive' : threat.status === 'mitigated' ? 'secondary' : 'outline'}>
                  {threat.status}
                </Badge>
              </div>
              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Detected At</span>
                  <span className="text-sm">{new Date(threat.detectedAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Last Updated</span>
                  <span className="text-sm">{new Date(threat.updatedAt).toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
