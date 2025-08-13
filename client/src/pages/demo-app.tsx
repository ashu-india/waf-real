import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Shield, AlertTriangle, Globe, Activity } from "lucide-react";

export default function DemoApp() {
  const handleOpenDemo = () => {
    // Open demo app in new tab - this would be the proxied URL through WAF
    window.open('http://localhost:8080/demo', '_blank');
  };

  const handleOpenDirect = () => {
    // Open demo app directly (bypassing WAF) for comparison
    window.open('http://localhost:3000', '_blank');
  };

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Demo Application</h1>
            <p className="text-lg text-gray-600">
              Test the WAF security features with our vulnerable demo application
            </p>
          </div>

          {/* Demo App Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Protected Demo App */}
            <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Shield className="text-green-600 h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Protected by WAF</h3>
                    <p className="text-sm text-gray-500">Traffic filtered through SecureGuard WAF</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">URL:</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800 font-mono">
                      :8080/demo
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Security:</span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Full WAF Protection
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Status:</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm text-green-600 font-medium">Active</span>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleOpenDemo}
                  className="w-full bg-green-600 text-white hover:bg-green-700 flex items-center justify-center space-x-2"
                  data-testid="open-protected-demo"
                >
                  <Shield className="h-4 w-4" />
                  <span>Open Protected Demo</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>

                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Shield className="h-4 w-4 text-green-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-green-900">Recommended for Testing</p>
                      <p className="text-xs text-green-700 mt-1">
                        All security attacks will be detected and blocked by the WAF
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Direct Demo App */}
            <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <Globe className="text-red-600 h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Direct Access</h3>
                    <p className="text-sm text-gray-500">Bypass WAF for comparison</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">URL:</span>
                    <Badge variant="secondary" className="bg-red-100 text-red-800 font-mono">
                      :3000
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Security:</span>
                    <Badge variant="destructive" className="bg-red-100 text-red-800">
                      No Protection
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Status:</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <span className="text-sm text-red-600 font-medium">Vulnerable</span>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleOpenDirect}
                  variant="outline"
                  className="w-full border-red-300 text-red-600 hover:bg-red-50 flex items-center justify-center space-x-2"
                  data-testid="open-direct-demo"
                >
                  <Globe className="h-4 w-4" />
                  <span>Open Direct Access</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>

                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-900">For Comparison Only</p>
                      <p className="text-xs text-red-700 mt-1">
                        Security attacks may succeed without WAF protection
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Test Scenarios */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Available Test Scenarios</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <h4 className="font-medium text-red-900">SQL Injection</h4>
                  </div>
                  <p className="text-sm text-red-700">
                    Test various SQL injection patterns including union selects, boolean-based, and comment-based attacks
                  </p>
                </div>

                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Activity className="h-5 w-5 text-orange-600" />
                    <h4 className="font-medium text-orange-900">XSS Attacks</h4>
                  </div>
                  <p className="text-sm text-orange-700">
                    Try script tag injections, event handlers, and JavaScript URL attacks
                  </p>
                </div>

                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Shield className="h-5 w-5 text-yellow-600" />
                    <h4 className="font-medium text-yellow-900">CSRF Protection</h4>
                  </div>
                  <p className="text-sm text-yellow-700">
                    Test cross-site request forgery protection mechanisms
                  </p>
                </div>

                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Globe className="h-5 w-5 text-purple-600" />
                    <h4 className="font-medium text-purple-900">Path Traversal</h4>
                  </div>
                  <p className="text-sm text-purple-700">
                    Attempt directory traversal and file inclusion attacks
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Usage Instructions */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">How to Test WAF Protection</h3>
              
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">1</div>
                  <div>
                    <p className="font-medium text-gray-900">Open the Protected Demo</p>
                    <p className="text-sm text-gray-600">Click the "Open Protected Demo" button above to access the application through the WAF</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">2</div>
                  <div>
                    <p className="font-medium text-gray-900">Try Security Tests</p>
                    <p className="text-sm text-gray-600">Use the test buttons on the demo page to trigger various security attacks</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">3</div>
                  <div>
                    <p className="font-medium text-gray-900">Monitor the Dashboard</p>
                    <p className="text-sm text-gray-600">Watch the real-time feed and analytics to see how attacks are detected and blocked</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-600">4</div>
                  <div>
                    <p className="font-medium text-gray-900">Compare Results</p>
                    <p className="text-sm text-gray-600">Optionally test the same attacks on the direct access version to see the difference</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
