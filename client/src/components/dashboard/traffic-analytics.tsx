import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function TrafficAnalytics() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  const { data: trafficLogs } = useQuery({
    queryKey: ['/api/traffic-logs'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  useEffect(() => {
    if (!chartRef.current || !trafficLogs) return;

    // Dynamically import Chart.js to avoid SSR issues
    import('chart.js/auto').then((Chart) => {
      const ctx = chartRef.current?.getContext('2d');
      if (!ctx) return;

      // Destroy existing chart
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      // Process traffic data for the last 24 hours
      const now = new Date();
      const hours = Array.from({ length: 24 }, (_, i) => {
        const hour = new Date(now.getTime() - (23 - i) * 60 * 60 * 1000);
        return hour.getHours().toString().padStart(2, '0') + ':00';
      });

      // Group traffic logs by hour
      const cleanTraffic = new Array(24).fill(0);
      const blockedTraffic = new Array(24).fill(0);

      trafficLogs.forEach((log: any) => {
        const logDate = new Date(log.timestamp);
        const hoursDiff = Math.floor((now.getTime() - logDate.getTime()) / (1000 * 60 * 60));
        
        if (hoursDiff >= 0 && hoursDiff < 24) {
          const index = 23 - hoursDiff;
          if (log.wasBlocked) {
            blockedTraffic[index]++;
          } else {
            cleanTraffic[index]++;
          }
        }
      });

      chartInstance.current = new Chart.default(ctx, {
        type: 'line',
        data: {
          labels: hours,
          datasets: [
            {
              label: 'Clean Traffic',
              data: cleanTraffic,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              tension: 0.4,
              fill: true,
            },
            {
              label: 'Blocked Requests',
              data: blockedTraffic,
              borderColor: '#EF4444',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              tension: 0.4,
              fill: true,
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: {
                color: '#F3F4F6'
              }
            },
            x: {
              grid: {
                color: '#F3F4F6'
              }
            }
          },
          interaction: {
            intersect: false,
            mode: 'index',
          },
        }
      });
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [trafficLogs]);

  return (
    <Card className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200" data-testid="traffic-analytics">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-secondary-900">Traffic Analytics</h3>
          <div className="flex items-center space-x-2">
            <Button 
              variant="default" 
              size="sm"
              className="bg-primary-100 text-primary-700 hover:bg-primary-200"
            >
              24H
            </Button>
            <Button variant="ghost" size="sm" className="text-secondary-500 hover:bg-gray-100">7D</Button>
            <Button variant="ghost" size="sm" className="text-secondary-500 hover:bg-gray-100">30D</Button>
          </div>
        </div>
        <div className="h-80">
          <canvas ref={chartRef} className="w-full h-full" data-testid="traffic-chart"></canvas>
        </div>
      </CardContent>
    </Card>
  );
}
