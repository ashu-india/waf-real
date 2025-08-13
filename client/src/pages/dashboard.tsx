import StatusBar from "@/components/layout/status-bar";
import MetricsOverview from "@/components/dashboard/metrics-overview";
import TrafficAnalytics from "@/components/dashboard/traffic-analytics";
import RealtimeFeed from "@/components/dashboard/realtime-feed";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Globe, Shield, Code, Globe2, Activity, AlertTriangle, Settings, FileText } from "lucide-react";

export default function Dashboard() {
  const { data: sites = [] } = useQuery({
    queryKey: ['/api/sites'],
    refetchInterval: 30000,
  });

  const { data: attackMetrics } = useQuery({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 10000,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['/api/alerts'],
    refetchInterval: 15000,
  });

  const { data: complianceStatus = [] } = useQuery({
    queryKey: ['/api/compliance/status'],
    refetchInterval: 60000,
  });

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <StatusBar />
      
      <div className="p-6">
        <MetricsOverview />

        {/* Traffic Analytics and Real-time Monitoring */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <TrafficAnalytics />
          <RealtimeFeed />
        </div>

        {/* Protected Sites Management */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Sites Overview */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-secondary-900">Protected Sites</h3>
                <Button className="bg-primary-500 text-white hover:bg-primary-600 flex items-center space-x-2" data-testid="add-site-button">
                  <span className="text-sm">+</span>
                  <span>Add Site</span>
                </Button>
              </div>
              
              <div className="space-y-4">
                {sites.length === 0 ? (
                  <div className="text-center py-8 text-secondary-500">
                    <Globe className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No sites configured</p>
                  </div>
                ) : (
                  sites.slice(0, 3).map((site: any) => (
                    <div key={site.id} className="border border-gray-200 rounded-lg p-4" data-testid={`site-${site.id}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                            <Globe2 className="text-green-600 h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="font-medium text-secondary-900">{site.name}</h4>
                            <p className="text-sm text-secondary-500">{site.url}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                          <span className="text-sm text-green-600 font-medium">
                            {site.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-center border-t pt-3">
                        <div>
                          <p className="text-lg font-semibold text-secondary-900">
                            {site.metrics?.requests || 0}
                          </p>
                          <p className="text-xs text-secondary-500">Requests</p>
                        </div>
                        <div>
                          <p className="text-lg font-semibold text-red-600">
                            {site.metrics?.blocked || 0}
                          </p>
                          <p className="text-xs text-secondary-500">Blocked</p>
                        </div>
                        <div>
                          <p className="text-lg font-semibold text-green-600">
                            {site.metrics?.uptime || 99.9}%
                          </p>
                          <p className="text-xs text-secondary-500">Uptime</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Attack Types Distribution */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Attack Types (Last 24h)</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                      <Code className="text-red-600 h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900">SQL Injection</p>
                      <p className="text-xs text-secondary-500">Database manipulation attempts</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-600">{attackMetrics?.attacks?.sqlInjection || 0}</p>
                    <p className="text-xs text-secondary-500">45.2%</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Globe className="text-orange-600 h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900">Cross-Site Scripting</p>
                      <p className="text-xs text-secondary-500">Script injection attempts</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-orange-600">{attackMetrics?.attacks?.xss || 0}</p>
                    <p className="text-xs text-secondary-500">30.1%</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Shield className="text-yellow-600 h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900">CSRF Attacks</p>
                      <p className="text-xs text-secondary-500">Cross-site request forgery</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-yellow-600">{attackMetrics?.attacks?.csrf || 0}</p>
                    <p className="text-xs text-secondary-500">13.8%</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Activity className="text-purple-600 h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900">DDoS Attempts</p>
                      <p className="text-xs text-secondary-500">Distributed denial of service</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-purple-600">{attackMetrics?.attacks?.ddos || 0}</p>
                    <p className="text-xs text-secondary-500">9.1%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Compliance and Security Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Compliance Status */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Compliance Status</h3>
              
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-secondary-900">OWASP Top 10</h4>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">Compliant</Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }}></div>
                  </div>
                  <p className="text-xs text-secondary-500 mt-2">95% implementation</p>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-secondary-900">PCI DSS</h4>
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Partial</Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '78%' }}></div>
                  </div>
                  <p className="text-xs text-secondary-500 mt-2">78% implementation</p>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-secondary-900">SOC 2 Type II</h4>
                    <Badge variant="destructive" className="bg-red-100 text-red-800">Non-compliant</Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-red-500 h-2 rounded-full" style={{ width: '62%' }}></div>
                  </div>
                  <p className="text-xs text-secondary-500 mt-2">62% implementation</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Rules Engine */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-secondary-900">Security Rules</h3>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-primary-100 text-primary-700 hover:bg-primary-200"
                  data-testid="manage-rules-button"
                >
                  Manage Rules
                </Button>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900 text-sm">SQL Injection Protection</p>
                      <p className="text-xs text-secondary-500">Blocks malicious SQL queries</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary-500"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900 text-sm">XSS Protection</p>
                      <p className="text-xs text-secondary-500">Prevents script injections</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary-500"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                      <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                    </div>
                    <div>
                      <p className="font-medium text-secondary-900 text-sm">Rate Limiting</p>
                      <p className="text-xs text-secondary-500">Controls request frequency</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary-500"></div>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* WAF Configuration */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-secondary-900">WAF Configuration</h3>
                <Badge variant="secondary" className="bg-green-100 text-green-800">Running on :8080</Badge>
              </div>
              
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-secondary-900 mb-2">Reverse Proxy</h4>
                  <div className="text-sm text-secondary-600">
                    <p>Target: <span className="font-mono bg-gray-100 px-2 py-1 rounded">localhost:3000</span></p>
                    <p className="mt-1">Mode: <span className="text-green-600 font-medium">Transparent</span></p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-secondary-900 mb-2">Security Level</h4>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div className="bg-orange-500 h-2 rounded-full" style={{ width: '75%' }}></div>
                    </div>
                    <span className="text-sm font-medium text-orange-600">High</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-primary-500 text-white hover:bg-primary-600 flex items-center justify-center space-x-2"
                  data-testid="advanced-settings-button"
                >
                  <Settings className="h-4 w-4" />
                  <span>Advanced Settings</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Alerts and Reporting */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Security Alerts */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-secondary-900">Recent Security Alerts</h3>
                <Button variant="ghost" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
                  View All
                </Button>
              </div>
              
              <div className="space-y-4">
                {alerts.length === 0 ? (
                  <div className="text-center py-8 text-secondary-500">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No recent alerts</p>
                  </div>
                ) : (
                  alerts.slice(0, 3).map((alert: any) => (
                    <div key={alert.id} className="border border-red-200 bg-red-50 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="text-red-500 h-5 w-5 mt-0.5" />
                        <div className="flex-1">
                          <h4 className="font-medium text-red-900">{alert.title}</h4>
                          <p className="text-sm text-red-700 mt-1">{alert.description}</p>
                          <div className="flex items-center space-x-4 mt-3 text-xs text-red-600">
                            <span>{new Date(alert.timestamp).toLocaleString()}</span>
                            <span>Severity: {alert.severity}</span>
                            <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-800 font-medium p-0 h-auto">
                              Investigate
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Compliance Report Generator */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-secondary-900 mb-6">Compliance Reporting</h3>
              
              <div className="space-y-6">
                <div className="border-t pt-4">
                  <h4 className="font-medium text-secondary-900 mb-3">Quick Reports</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      variant="outline" 
                      className="text-sm"
                      data-testid="security-summary-button"
                    >
                      Security Summary
                    </Button>
                    <Button variant="outline" className="text-sm">
                      Attack Analytics
                    </Button>
                    <Button variant="outline" className="text-sm">
                      Compliance Gap
                    </Button>
                    <Button variant="outline" className="text-sm">
                      Performance
                    </Button>
                  </div>
                </div>

                <Button 
                  className="w-full bg-primary-500 text-white hover:bg-primary-600 font-medium flex items-center justify-center space-x-2"
                  data-testid="generate-report-button"
                >
                  <FileText className="h-4 w-4" />
                  <span>Generate Custom Report</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
