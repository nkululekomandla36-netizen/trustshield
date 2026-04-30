import { Link } from "wouter";
import { 
  useListAssets,
  getListAssetsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, Filter, Server, Laptop, Network, Cloud, AppWindow, Database } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AssetsList() {
  const { data: assets, isLoading } = useListAssets(
    {},
    { query: { queryKey: getListAssetsQueryKey() } }
  );

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'server': return <Server className="h-4 w-4 text-muted-foreground" />;
      case 'workstation': return <Laptop className="h-4 w-4 text-muted-foreground" />;
      case 'network_device': return <Network className="h-4 w-4 text-muted-foreground" />;
      case 'cloud_resource': return <Cloud className="h-4 w-4 text-muted-foreground" />;
      case 'application': return <AppWindow className="h-4 w-4 text-muted-foreground" />;
      case 'database': return <Database className="h-4 w-4 text-muted-foreground" />;
      default: return <Server className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Asset Inventory</h1>
          <p className="text-muted-foreground">Monitored systems and their current risk profiles.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Asset
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search assets by name or IP..."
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
                <TableHead>Asset</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Last Seen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  </TableRow>
                ))
              ) : assets?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No assets found.
                  </TableCell>
                </TableRow>
              ) : assets?.map((asset) => (
                <TableRow key={asset.id} className="hover:bg-muted/50">
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-muted rounded-md">
                        {getAssetIcon(asset.type)}
                      </div>
                      <div>
                        <div className="font-medium">{asset.name}</div>
                        <div className="text-xs text-muted-foreground">{asset.type.replace('_', ' ')}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {asset.ipAddress || "N/A"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      asset.riskLevel === 'critical' ? 'border-destructive text-destructive' :
                      asset.riskLevel === 'high' ? 'border-orange-500 text-orange-500' :
                      asset.riskLevel === 'medium' ? 'border-yellow-500 text-yellow-500' :
                      'border-blue-500 text-blue-500'
                    }>
                      {asset.riskLevel}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {asset.owner || "Unassigned"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {asset.lastSeen ? new Date(asset.lastSeen).toLocaleString() : "Never"}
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
