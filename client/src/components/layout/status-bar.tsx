import { useQuery } from "@tanstack/react-query";
import { Shield, Globe, ShieldAlert } from "lucide-react";

export default function StatusBar() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['/api/dashboard/metrics'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  if (isLoading) {
    return (
      <div className="bg-white border-b px-6 py-3 animate-pulse">
        <div className="flex items-center space-x-6">
          <div className="h-4 bg-gray-200 rounded w-32"></div>
          <div className="h-4 bg-gray-200 rounded w-24"></div>
          <div className="h-4 bg-gray-200 rounded w-40"></div>
        </div>
      </div>
    );
  }

  const lastUpdated = new Date().toLocaleTimeString();
  const wafStatus = "Active"; // Would come from actual WAF status
  const sitesProtected = metrics?.sites?.active || 0;
  const threatsBlocked = metrics?.attacks?.totalAttacks || 0;

  return (
    <div className="bg-white border-b px-6 py-3" data-testid="status-bar">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-secondary-900" data-testid="waf-status">
              WAF Status: {wafStatus}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Shield className="text-green-500 h-4 w-4" />
            <span className="text-sm text-secondary-700" data-testid="sites-protected">
              {sitesProtected} Sites Protected
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <ShieldAlert className="text-orange-500 h-4 w-4" />
            <span className="text-sm text-secondary-700" data-testid="threats-blocked">
              {threatsBlocked} Threats Blocked Today
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-secondary-500">Last updated:</span>
          <span className="text-sm font-medium text-secondary-900" data-testid="last-updated">
            {lastUpdated}
          </span>
        </div>
      </div>
    </div>
  );
}
