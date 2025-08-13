import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertTriangle, XCircle, FileText } from "lucide-react";

interface ComplianceStatusProps {
  siteId: string;
}

export default function ComplianceStatus({ siteId }: ComplianceStatusProps) {
  const { data: complianceStatus = [] } = useQuery({
    queryKey: ['/api/compliance/status', { siteId }],
    enabled: !!siteId,
  });

  const { data: frameworks = [] } = useQuery({
    queryKey: ['/api/compliance/frameworks'],
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'partial':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'non_compliant':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-100 text-green-800';
      case 'partial':
        return 'bg-yellow-100 text-yellow-800';
      case 'non_compliant':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getProgressColor = (score: number) => {
    if (score >= 90) return 'bg-green-500';
    if (score >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-6">Detailed Compliance Status</h3>
        
        {complianceStatus.length === 0 ? (
          <div className="text-center py-8 text-secondary-500">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No compliance assessments available</p>
            <p className="text-sm mt-1">Run assessments to see detailed compliance status</p>
          </div>
        ) : (
          <div className="space-y-6">
            {complianceStatus.map((status: any) => {
              const framework = frameworks.find((f: any) => f.id === status.frameworkId);
              if (!framework) return null;

              return (
                <div key={status.id} className="border border-gray-200 rounded-lg p-6" data-testid={`compliance-detail-${framework.name}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(status.status)}
                      <div>
                        <h4 className="text-lg font-medium text-secondary-900">{framework.name}</h4>
                        <p className="text-sm text-secondary-500">{framework.description}</p>
                      </div>
                    </div>
                    
                    <Badge className={getStatusColor(status.status)} variant="secondary">
                      {status.status.replace('_', ' ').charAt(0).toUpperCase() + 
                       status.status.replace('_', ' ').slice(1)}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-secondary-900">{status.overallScore}%</p>
                      <p className="text-sm text-secondary-500">Overall Score</p>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{status.implementedControls}</p>
                      <p className="text-sm text-secondary-500">Implemented</p>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-2xl font-bold text-secondary-900">{status.totalControls}</p>
                      <p className="text-sm text-secondary-500">Total Controls</p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-secondary-600 mb-2">
                      <span>Implementation Progress</span>
                      <span>{status.overallScore}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className={`h-3 rounded-full transition-all duration-300 ${getProgressColor(status.overallScore)}`}
                        style={{ width: `${status.overallScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {status.gaps && status.gaps.length > 0 && (
                    <div>
                      <h5 className="font-medium text-secondary-900 mb-3">
                        Compliance Gaps ({status.gaps.length})
                      </h5>
                      <div className="space-y-3">
                        {status.gaps.slice(0, 5).map((gap: any, index: number) => (
                          <div key={index} className="p-3 bg-red-50 border border-red-200 rounded-lg" data-testid={`gap-${index}`}>
                            <h6 className="font-medium text-red-900">{gap.name}</h6>
                            <p className="text-sm text-red-700 mt-1">{gap.description}</p>
                            {gap.gaps && gap.gaps.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-red-600 font-medium">Missing implementations:</p>
                                <ul className="text-xs text-red-600 mt-1 ml-4">
                                  {gap.gaps.map((missingGap: string, gapIndex: number) => (
                                    <li key={gapIndex} className="list-disc">{missingGap}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                        
                        {status.gaps.length > 5 && (
                          <div className="text-center">
                            <p className="text-sm text-secondary-500">
                              And {status.gaps.length - 5} more gaps...
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t text-sm text-secondary-500">
                    <p>Last assessed: {new Date(status.lastAssessed).toLocaleString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
