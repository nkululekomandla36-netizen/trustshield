import { Link } from "wouter";
import { 
  useListIncidents,
  getListIncidentsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function IncidentsList() {
  const { data: incidents, isLoading } = useListIncidents(
    {},
    { query: { queryKey: getListIncidentsQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Incident Response</h1>
          <p className="text-muted-foreground">Manage active security incidents and track resolution.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Declare Incident
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search incidents..."
                className="pl-8 bg-background"
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Priority</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>Opened At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : incidents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No incidents found.
                  </TableCell>
                </TableRow>
              ) : incidents?.map((incident) => (
                <TableRow key={incident.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell>
                    <Badge variant="outline" className={
                      incident.priority === 'p1' ? 'border-destructive text-destructive font-bold' :
                      incident.priority === 'p2' ? 'border-orange-500 text-orange-500 font-semibold' :
                      incident.priority === 'p3' ? 'border-yellow-500 text-yellow-500' :
                      'border-muted-foreground text-muted-foreground'
                    }>
                      {incident.priority.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/incidents/${incident.id}`} className="hover:underline">
                      {incident.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      incident.status === 'open' ? 'destructive' : 
                      incident.status === 'investigating' ? 'default' : 
                      incident.status === 'contained' ? 'secondary' : 'outline'
                    }>
                      {incident.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{incident.category.replace(/_/g, " ")}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{incident.assignee || "Unassigned"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(incident.openedAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
