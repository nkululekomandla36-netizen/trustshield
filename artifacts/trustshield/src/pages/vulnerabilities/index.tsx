import { Link } from "wouter";
import { 
  useListVulnerabilities,
  getListVulnerabilitiesQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function VulnerabilitiesList() {
  const { data: vulns, isLoading } = useListVulnerabilities(
    {},
    { query: { queryKey: getListVulnerabilitiesQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Vulnerability Tracker</h1>
          <p className="text-muted-foreground">Identify and remediate system vulnerabilities.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Report Vulnerability
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search vulnerabilities or CVEs..."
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
                <TableHead>CVE ID</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>CVSS</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Discovered At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : vulns?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No vulnerabilities found.
                  </TableCell>
                </TableRow>
              ) : vulns?.map((vuln) => (
                <TableRow key={vuln.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <Link href={`/vulnerabilities/${vuln.id}`} className="hover:underline">
                      {vuln.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">{vuln.cveId || "N/A"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      vuln.severity === 'critical' ? 'border-destructive text-destructive' :
                      vuln.severity === 'high' ? 'border-orange-500 text-orange-500' :
                      vuln.severity === 'medium' ? 'border-yellow-500 text-yellow-500' :
                      'border-blue-500 text-blue-500'
                    }>
                      {vuln.severity}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono">{vuln.cvssScore ? vuln.cvssScore.toFixed(1) : "N/A"}</TableCell>
                  <TableCell>
                    <Badge variant={vuln.status === 'open' ? 'destructive' : vuln.status === 'in_progress' ? 'secondary' : 'outline'}>
                      {vuln.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(vuln.discoveredAt).toLocaleDateString()}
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
