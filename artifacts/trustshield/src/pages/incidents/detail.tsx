import { useRoute } from "wouter";
import { 
  useGetIncident,
  getGetIncidentQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function IncidentDetail() {
  const [, params] = useRoute("/incidents/:id");
  const id = parseInt(params?.id || "0", 10);

  const { data: incident, isLoading } = useGetIncident(id, {
    query: { 
      queryKey: getGetIncidentQueryKey(id),
      enabled: !!id
    }
  });

  if (isLoading) {
    return <div className="p-8 space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-32 w-full" /></div>;
  }

  if (!incident) {
    return <div className="p-8 text-center">Incident not found.</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Badge variant="outline" className={
            incident.priority === 'p1' ? 'border-destructive text-destructive font-bold' :
            incident.priority === 'p2' ? 'border-orange-500 text-orange-500 font-semibold' :
            incident.priority === 'p3' ? 'border-yellow-500 text-yellow-500' :
            'border-muted-foreground text-muted-foreground'
          }>
            {incident.priority.toUpperCase()}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">{incident.title}</h1>
        </div>
        <p className="text-muted-foreground">Incident ID: {incident.id}</p>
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
                <p className="text-sm leading-relaxed">{incident.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Category</h4>
                  <p className="text-sm">{incident.category.replace(/_/g, " ")}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">Assignee</h4>
                  <p className="text-sm">{incident.assignee || "Unassigned"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {incident.timeline || "No timeline events recorded yet."}
              </p>
            </CardContent>
          </Card>

          {incident.affectedSystems && incident.affectedSystems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Affected Systems</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground">
                  {incident.affectedSystems.map((system, i) => (
                    <li key={i}>{system}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status & Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={
                  incident.status === 'open' ? 'destructive' : 
                  incident.status === 'investigating' ? 'default' : 
                  incident.status === 'contained' ? 'secondary' : 'outline'
                }>
                  {incident.status}
                </Badge>
              </div>
              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Opened At</span>
                  <span className="text-sm">{new Date(incident.openedAt).toLocaleString()}</span>
                </div>
                {incident.resolvedAt && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Resolved At</span>
                    <span className="text-sm">{new Date(incident.resolvedAt).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Last Updated</span>
                  <span className="text-sm">{new Date(incident.updatedAt).toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
