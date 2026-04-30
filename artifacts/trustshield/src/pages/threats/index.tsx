import { useState } from "react";
import { Link } from "wouter";
import { 
  useListThreats,
  getListThreatsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ShieldAlert, Plus, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function ThreatsList() {
  const { data: threats, isLoading } = useListThreats(
    {},
    { query: { queryKey: getListThreatsQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Threat Intelligence</h1>
          <p className="text-muted-foreground">Monitor and manage active security threats.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Threat
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search threats..."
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
                <TableHead>Title</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Detected At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : threats?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No threats found.
                  </TableCell>
                </TableRow>
              ) : threats?.map((threat) => (
                <TableRow key={threat.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <Link href={`/threats/${threat.id}`} className="hover:underline">
                      {threat.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      threat.severity === 'critical' ? 'border-destructive text-destructive' :
                      threat.severity === 'high' ? 'border-orange-500 text-orange-500' :
                      threat.severity === 'medium' ? 'border-yellow-500 text-yellow-500' :
                      'border-blue-500 text-blue-500'
                    }>
                      {threat.severity}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={threat.status === 'active' ? 'destructive' : threat.status === 'mitigated' ? 'secondary' : 'outline'}>
                      {threat.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{threat.type}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(threat.detectedAt).toLocaleString()}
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
