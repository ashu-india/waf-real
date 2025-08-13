import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Globe, Activity, Settings, ExternalLink } from "lucide-react";

export default function SiteManagement() {
  const { data: sites = [] } = useQuery({
    queryKey: ['/api/sites'],
  });

  const handleViewProxyConfig = (siteId: string) => {
    // This would open a modal or navigate to proxy configuration
    console.log('View proxy config for site:', siteId);
  };

  const handleViewAnalytics = (siteId: string) => {
    // This would navigate to analytics page filtered by site
    console.log('View analytics for site:', siteId);
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-6">Proxy Configuration</h3>
        
        {sites.length === 0 ? (
          <div className="text-center py-8 text-secondary-500">
            <Globe className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No sites configured for proxy</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sites.map((site: any) => (
              <div key={site.id} className="border border-gray-200 rounded-lg p-4" data-testid={`proxy-config-${site.id}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      site.isActive ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      <Globe className={`h-4 w-4 ${
                        site.isActive ? 'text-green-600' : 'text-gray-400'
                      }`} />
                    </div>
                    <div>
                      <h4 className="font-medium text-secondary-900">{site.name}</h4>
                      <p className="text-sm text-secondary-500">WAF Proxy Configuration</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Badge variant={site.isActive ? "default" : "secondary"} className={
                      site.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"
                    }>
                      {site.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Proxy URL</label>
                    <div className="mt-1 p-2 bg-gray-50 rounded border font-mono text-sm">
                      http://localhost:8080/{site.id}
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Target URL</label>
                    <div className="mt-1 p-2 bg-gray-50 rounded border font-mono text-sm">
                      {site.targetUrl}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Security Level</label>
                    <div className="mt-1">
                      <Badge variant="secondary" className={
                        site.securityLevel === 'high' ? 'bg-red-100 text-red-800' :
                        site.securityLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }>
                        {site.securityLevel.charAt(0).toUpperCase() + site.securityLevel.slice(1)}
                      </Badge>
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Requests (24h)</label>
                    <div className="mt-1 text-lg font-semibold text-secondary-900">
                      {site.metrics?.requests || 0}
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Blocked (24h)</label>
                    <div className="mt-1 text-lg font-semibold text-red-600">
                      {site.metrics?.blocked || 0}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewProxyConfig(site.id)}
                      data-testid={`view-config-${site.id}`}
                    >
                      <Settings className="h-3 w-3 mr-1" />
                      Configure
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewAnalytics(site.id)}
                      data-testid={`view-analytics-${site.id}`}
                    >
                      <Activity className="h-3 w-3 mr-1" />
                      Analytics
                    </Button>
                  </div>
                  
                  {site.isActive && (
                    <Button
                      size="sm"
                      className="bg-primary-500 text-white hover:bg-primary-600"
                      onClick={() => window.open(`http://localhost:8080/${site.id}`, '_blank')}
                      data-testid={`test-proxy-${site.id}`}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Test Proxy
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
