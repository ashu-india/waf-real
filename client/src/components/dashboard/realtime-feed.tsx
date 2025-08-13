import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Shield, Info, Ban } from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";

interface RealtimeEvent {
  id: string;
  type: 'attack' | 'block' | 'info' | 'warning';
  title: string;
  description: string;
  ip?: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export default function RealtimeFeed() {
  const [events, setEvents] = useState<RealtimeEvent[]>([]);
  const { lastMessage, isConnected } = useWebSocket();

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage);
        
        if (data.type === 'attack_blocked' || data.type === 'security_event') {
          const newEvent: RealtimeEvent = {
            id: data.id || Date.now().toString(),
            type: data.eventType || 'attack',
            title: data.title || 'Security Event',
            description: data.description || 'Security event detected',
            ip: data.ip,
            timestamp: new Date().toISOString(),
            severity: data.severity || 'medium'
          };

          setEvents(prev => [newEvent, ...prev.slice(0, 9)]); // Keep only 10 recent events
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  // Add some initial demo events if none exist
  useEffect(() => {
    if (events.length === 0) {
      const demoEvents: RealtimeEvent[] = [
        {
          id: '1',
          type: 'attack',
          title: 'SQL Injection Blocked',
          description: 'Malicious SQL injection attempt detected and blocked',
          ip: '192.168.1.45',
          timestamp: new Date(Date.now() - 2000).toISOString(),
          severity: 'high'
        },
        {
          id: '2',
          type: 'attack',
          title: 'XSS Attempt Blocked',
          description: 'Cross-site scripting attack prevented',
          ip: '10.0.0.123',
          timestamp: new Date(Date.now() - 15000).toISOString(),
          severity: 'medium'
        },
        {
          id: '3',
          type: 'warning',
          title: 'Rate Limit Applied',
          description: 'Request rate limit exceeded for IP address',
          ip: '203.0.113.0',
          timestamp: new Date(Date.now() - 32000).toISOString(),
          severity: 'low'
        },
        {
          id: '4',
          type: 'info',
          title: 'Security Rule Updated',
          description: 'XSS protection rule has been activated',
          timestamp: new Date(Date.now() - 60000).toISOString(),
          severity: 'low'
        }
      ];
      setEvents(demoEvents);
    }
  }, [events.length]);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'attack':
        return <AlertTriangle className="h-5 w-5" />;
      case 'block':
        return <Ban className="h-5 w-5" />;
      case 'warning':
        return <Shield className="h-5 w-5" />;
      case 'info':
        return <Info className="h-5 w-5" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  const getEventColor = (type: string, severity: string) => {
    if (type === 'attack' || severity === 'high' || severity === 'critical') {
      return 'bg-red-50 border-red-200 text-red-500';
    }
    if (type === 'warning' || severity === 'medium') {
      return 'bg-orange-50 border-orange-200 text-orange-500';
    }
    if (type === 'block') {
      return 'bg-yellow-50 border-yellow-200 text-yellow-600';
    }
    return 'bg-blue-50 border-blue-200 text-blue-500';
  };

  const getEventTextColor = (type: string, severity: string) => {
    if (type === 'attack' || severity === 'high' || severity === 'critical') {
      return 'text-red-900';
    }
    if (type === 'warning' || severity === 'medium') {
      return 'text-orange-900';
    }
    if (type === 'block') {
      return 'text-yellow-900';
    }
    return 'text-blue-900';
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const eventTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - eventTime.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    }
    if (diffInSeconds < 3600) {
      return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    }
    return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200" data-testid="realtime-feed">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-secondary-900">Real-time Activity</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-xs text-secondary-500">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
        
        <div className="space-y-4 max-h-80 overflow-y-auto" data-testid="event-list">
          {events.length === 0 ? (
            <div className="text-center py-8 text-secondary-500">
              <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No recent security events</p>
            </div>
          ) : (
            events.map((event) => (
              <div
                key={event.id}
                className={`flex items-start space-x-3 p-3 rounded-lg border ${getEventColor(event.type, event.severity)}`}
                data-testid={`event-${event.type}`}
              >
                <div className="mt-0.5">
                  {getEventIcon(event.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${getEventTextColor(event.type, event.severity)}`}>
                    {event.title}
                  </p>
                  <p className={`text-xs mt-1 ${getEventTextColor(event.type, event.severity)} opacity-80`}>
                    {event.description}
                  </p>
                  <div className="flex items-center space-x-3 mt-2 text-xs opacity-70">
                    {event.ip && (
                      <span>IP: {event.ip}</span>
                    )}
                    <span>{formatTimeAgo(event.timestamp)}</span>
                    <Badge variant="outline" className="text-xs px-1 py-0">
                      {event.severity}
                    </Badge>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
