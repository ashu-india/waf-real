import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, Bell, Globe, BarChart3, CheckSquare, Monitor } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Navbar() {
  const [location] = useLocation();

  const { data: alertCount = 0 } = useQuery({
    queryKey: ['/api/alerts/count'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const navItems = [
    { path: "/", label: "Dashboard", icon: BarChart3 },
    { path: "/sites", label: "Sites", icon: Globe },
    { path: "/analytics", label: "Analytics", icon: Monitor },
    { path: "/compliance", label: "Compliance", icon: CheckSquare },
  ];

  return (
    <nav className="bg-white shadow-md border-b border-gray-200 fixed w-full top-0 z-50" data-testid="navbar">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <Shield className="text-white h-5 w-5" />
            </div>
            <h1 className="text-xl font-medium text-secondary-900">SecureGuard WAF</h1>
          </div>
          <div className="hidden md:flex items-center space-x-1 ml-8">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.path;
              
              return (
                <Link key={item.path} href={item.path}>
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    className={`px-4 py-2 rounded-lg font-medium flex items-center space-x-2 ${
                      isActive 
                        ? "bg-primary-500 text-white hover:bg-primary-600" 
                        : "text-secondary-700 hover:bg-gray-100"
                    }`}
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <Link href="/demo">
            <Button variant="outline" className="flex items-center space-x-2" data-testid="demo-app-link">
              <Monitor className="h-4 w-4" />
              <span>Demo App</span>
            </Button>
          </Link>
          
          {/* Alert Badge */}
          <div className="relative">
            <Button variant="ghost" className="p-2 relative" data-testid="alerts-button">
              <Bell className="h-5 w-5" />
              {alertCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  data-testid="alert-count"
                >
                  {alertCount > 99 ? '99+' : alertCount}
                </Badge>
              )}
            </Button>
          </div>
          
          {/* User Menu */}
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <p className="text-sm font-medium text-secondary-900" data-testid="user-name">Admin User</p>
              <p className="text-xs text-secondary-500">Security Administrator</p>
            </div>
            <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-white font-medium">AU</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
