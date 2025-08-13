import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBar from "@/components/layout/status-bar";
import TrafficAnalytics from "@/components/dashboard/traffic-analytics";
import { BarChart3, TrendingUp, Eye, Download, Filter, Calendar } from "lucide-react";

export default function Analytics() {
  const [timeRange, setTimeRange] = useState('24h');
  const [selectedSite, setSelectedSite] = useState('all');

  const { data: sites = [] } = useQuery({
    queryKey: ['/api/sites'],
  });

  const { data: trafficLogs = [] } = useQuery({
    queryKey: ['/api/traffic-logs', { siteId: selectedSite !== 'all' ? selectedSite : undefined }],
    refetchInterval: 30000,
  });

  const { data: attackEvents = [] } = useQuery({
    queryKey: ['/api/attack-events', { siteId: selectedSite !== 'all' ? selectedSite : undefined }],
    refetchInterval: 30000,
  });

  const { data: metrics } = useQuery({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 10000,
  });

  // Process analytics data
  const processTrafficData = () => {
    const now = new Date();
    const timeRangeHours = timeRange === '24h' ? 24 : timeRange === '7d' ? 168 : 720;
    
    // Group traffic by hour for charts
    const hourlyData = new Array(Math.min(timeRangeHours, 24)).fill(0).map((_, i) => {
      const hour = new Date(now.getTime() - (timeRangeHours - 1 - i) * 60 * 60 * 1000);
      return {
        time: hour.getHours().toString().padStart(2, '0') + ':00',
        requests: 0,
        blocked: 0,
        clean: 0
      };
    });

    trafficLogs.forEach((log: any) => {
      const logDate = new Date(log.timestamp);
      const hoursDiff = Math.floor((now.getTime() - logDate.getTime()) / (1000 * 60 * 60));
      
      if (hoursDiff >= 0 && hoursDiff < Math.min(timeRangeHours, 24)) {
        const index = Math.min(timeRangeHours, 24) - 1 - hoursDiff;
        if (index >= 0 && index < hourlyData.length) {
          hourlyData[index].requests++;
          if (log.wasBlocked) {
            hourlyData[index].blocked++;
          } else {
            hourlyData[index].clean++;
          }
        }
      }
    });

    return hourlyData;
  };

  const getTopAttackTypes = () => {
    const attackTypes: { [key: string]: number } = {};
    
    attackEvents.forEach((event: any) => {
      attackTypes[event.attackType] = (attackTypes[event.attackType] || 0) + 1;
    });

    return Object.entries(attackTypes)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }));
  };

  const getTopTargetedPaths = () => {
    const paths: { [key: string]: number } = {};
    
    trafficLogs.forEach((log: any) => {
      if (log.wasBlocked) {
        paths[log.path] = (paths[log.path] || 0) + 1;
      }
    });

    return Object.entries(paths)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([path, count]) => ({ path, count }));
  };

  const hourlyData = processTrafficData();
  const topAttackTypes = getTopAttackTypes();
  const topTargetedPaths = getTopTargetedPaths();

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <StatusBar />
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Security Analytics</h1>
            <p className="text-gray-600 mt-1">Advanced traffic and security analysis</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Select value={selectedSite} onValueChange={setSelectedSite}>
              <SelectTrigger className="w-48" data-testid="site-filter">
                <SelectValue placeholder="Select site" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sites</SelectItem>
                {sites.map((site: any) => (
                  <SelectItem key={site.id} value={site.id}>
                    {site.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-32" data-testid="time-range-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24 Hours</SelectItem>
                <SelectItem value="7d">7 Days</SelectItem>
                <SelectItem value="30d">30 Days</SelectItem>
              </SelectContent>
            </Select>
            
            <Button variant="outline" className="flex items-center space-x-2" data-testid="export-data-button">
              <Download className="h-4 w-4" />
              <span>Export</span>
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500">Total Requests</p>
                  <p className="text-2xl font-bold text-secondary-900 mt-2" data-testid="analytics-total-requests">
                    {trafficLogs.length.toLocaleString()}
                  </p>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="text-blue-600 h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500">Blocked Requests</p>
                  <p className="text-2xl font-bold text-red-600 mt-2" data-testid="analytics-blocked-requests">
                    {trafficLogs.filter((log: any) => log.wasBlocked).length.toLocaleString()}
                  </p>
                </div>
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-red-600 h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500">Unique IPs</p>
                  <p className="text-2xl font-bold text-secondary-900 mt-2" data-testid="analytics-unique-ips">
                    {new Set(trafficLogs.map((log: any) => log.clientIp)).size.toLocaleString()}
                  </p>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Eye className="text-green-600 h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-secondary-500">Avg Response Time</p>
                  <p className="text-2xl font-bold text-secondary-900 mt-2" data-testid="analytics-response-time">
                    {Math.round(
                      trafficLogs.reduce((acc: number, log: any) => acc + (log.responseTime || 0), 0) / 
                      Math.max(trafficLogs.length, 1)
                    )}ms
                  </p>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Calendar className="text-purple-600 h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Traffic Analytics Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <TrafficAnalytics />
          
          {/* Top Attack Types */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Top Attack Types</h3>
              
              <div className="space-y-4">
                {topAttackTypes.length === 0 ? (
                  <div className="text-center py-8 text-secondary-500">
                    <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No attacks detected</p>
                  </div>
                ) : (
                  topAttackTypes.map((attack) => (
                    <div key={attack.type} className="flex items-center justify-between" data-testid={`attack-type-${attack.type}`}>
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                          <Filter className="text-red-600 h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-secondary-900">
                            {attack.type.replace('_', ' ').toUpperCase()}
                          </p>
                          <p className="text-xs text-secondary-500">Security threat</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-red-600">{attack.count}</p>
                        <p className="text-xs text-secondary-500">
                          {((attack.count / attackEvents.length) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Most Targeted Paths */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Most Targeted Paths</h3>
              
              <div className="space-y-4">
                {topTargetedPaths.length === 0 ? (
                  <div className="text-center py-8 text-secondary-500">
                    <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No blocked requests</p>
                  </div>
                ) : (
                  topTargetedPaths.map((path) => (
                    <div key={path.path} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg" data-testid={`targeted-path-${path.path}`}>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-sm text-secondary-900 truncate">{path.path}</p>
                        <p className="text-xs text-secondary-500">Blocked {path.count} times</p>
                      </div>
                      <div className="ml-4">
                        <div className="w-20 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-red-500 h-2 rounded-full" 
                            style={{ 
                              width: `${Math.min((path.count / Math.max(...topTargetedPaths.map(p => p.count))) * 100, 100)}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Geographic Distribution */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Request Sources</h3>
              
              <div className="space-y-4">
                {/* Top IPs by request count */}
                {(() => {
                  const ipCounts: { [key: string]: number } = {};
                  trafficLogs.forEach((log: any) => {
                    ipCounts[log.clientIp] = (ipCounts[log.clientIp] || 0) + 1;
                  });
                  
                  return Object.entries(ipCounts)
                    .sort(([, a], [, b]) => (b as number) - (a as number))
                    .slice(0, 5)
                    .map(([ip, count]) => (
                      <div key={ip} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg" data-testid={`ip-${ip}`}>
                        <div>
                          <p className="font-mono text-sm text-secondary-900">{ip}</p>
                          <p className="text-xs text-secondary-500">
                            {trafficLogs.filter((log: any) => log.clientIp === ip && log.wasBlocked).length} blocked
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-secondary-900">{count}</p>
                          <p className="text-xs text-secondary-500">requests</p>
                        </div>
                      </div>
                    ));
                })()}
                
                {trafficLogs.length === 0 && (
                  <div className="text-center py-8 text-secondary-500">
                    <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No traffic data</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
