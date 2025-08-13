import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, Shield, CheckCircle, Clock } from "lucide-react";

export default function MetricsOverview() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-24"></div>
                  <div className="h-8 bg-gray-200 rounded w-20"></div>
                  <div className="h-3 bg-gray-200 rounded w-32"></div>
                </div>
                <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const totalRequests = metrics?.traffic?.totalRequests || 0;
  const blockedRequests = metrics?.traffic?.blockedRequests || 0;
  const avgResponseTime = Math.round(metrics?.traffic?.avgResponseTime || 0);
  const cleanTrafficPercentage = totalRequests > 0 
    ? ((totalRequests - blockedRequests) / totalRequests * 100).toFixed(1)
    : '0';

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" data-testid="metrics-overview">
      {/* Total Requests */}
      <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-500">Total Requests</p>
              <p className="text-3xl font-bold text-secondary-900 mt-2" data-testid="total-requests">
                {formatNumber(totalRequests)}
              </p>
              <p className="text-sm text-green-600 mt-2">↗ +12.5% from yesterday</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="text-blue-600 h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Blocked Attacks */}
      <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-500">Blocked Attacks</p>
              <p className="text-3xl font-bold text-red-600 mt-2" data-testid="blocked-attacks">
                {formatNumber(blockedRequests)}
              </p>
              <p className="text-sm text-red-600 mt-2">↗ +5.2% from yesterday</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <Shield className="text-red-600 h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clean Traffic */}
      <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-500">Clean Traffic</p>
              <p className="text-3xl font-bold text-green-600 mt-2" data-testid="clean-traffic">
                {cleanTrafficPercentage}%
              </p>
              <p className="text-sm text-green-600 mt-2">↗ +0.8% from yesterday</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-600 h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Response Time */}
      <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-500">Avg Response Time</p>
              <p className="text-3xl font-bold text-secondary-900 mt-2" data-testid="response-time">
                {avgResponseTime}ms
              </p>
              <p className="text-sm text-green-600 mt-2">↘ -3ms from yesterday</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Clock className="text-purple-600 h-6 w-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
