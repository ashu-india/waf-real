import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import ComplianceStatus from "@/components/compliance/compliance-status";
import StatusBar from "@/components/layout/status-bar";
import { CheckCircle, AlertTriangle, XCircle, FileText, Download, Play, Settings } from "lucide-react";

export default function Compliance() {
  const [selectedSite, setSelectedSite] = useState('');

  const { data: sites = [] } = useQuery({
    queryKey: ['/api/sites'],
  });

  const { data: frameworks = [] } = useQuery({
    queryKey: ['/api/compliance/frameworks'],
  });

  const { data: complianceStatus = [] } = useQuery({
    queryKey: ['/api/compliance/status', { siteId: selectedSite || undefined }],
    enabled: !!selectedSite,
  });

  const { data: gapAnalysis } = useQuery({
    queryKey: ['/api/compliance/gap-analysis', selectedSite],
    enabled: !!selectedSite,
  });

  const assessmentMutation = useMutation({
    mutationFn: async ({ siteId, frameworkId }: { siteId: string; frameworkId: string }) => {
      const response = await apiRequest('POST', `/api/compliance/assess/${siteId}/${frameworkId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/compliance/status'] });
      toast({
        title: "Success",
        description: "Compliance assessment completed",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to perform compliance assessment",
        variant: "destructive",
      });
    },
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

  const handleRunAssessment = (frameworkId: string) => {
    if (!selectedSite) {
      toast({
        title: "Error",
        description: "Please select a site first",
        variant: "destructive",
      });
      return;
    }

    assessmentMutation.mutate({ siteId: selectedSite, frameworkId });
  };

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <StatusBar />
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Compliance Management</h1>
            <p className="text-gray-600 mt-1">Monitor and manage compliance across security frameworks</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Select value={selectedSite} onValueChange={setSelectedSite}>
              <SelectTrigger className="w-64" data-testid="site-selector">
                <SelectValue placeholder="Select a site to analyze" />
              </SelectTrigger>
              <SelectContent>
                {sites.map((site: any) => (
                  <SelectItem key={site.id} value={site.id}>
                    {site.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button variant="outline" className="flex items-center space-x-2" data-testid="export-compliance-button">
              <Download className="h-4 w-4" />
              <span>Export Report</span>
            </Button>
          </div>
        </div>

        {!selectedSite ? (
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Site</h3>
              <p className="text-gray-600 mb-6">Choose a site from the dropdown above to view its compliance status</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Overview Cards */}
            {gapAnalysis && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-secondary-500">Overall Score</p>
                        <p className="text-3xl font-bold text-secondary-900 mt-2" data-testid="overall-score">
                          {gapAnalysis.overallScore}%
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FileText className="text-blue-600 h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-secondary-500">Compliant Frameworks</p>
                        <p className="text-3xl font-bold text-green-600 mt-2" data-testid="compliant-frameworks">
                          {gapAnalysis.compliantFrameworks}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                        <CheckCircle className="text-green-600 h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-secondary-500">Partial Compliance</p>
                        <p className="text-3xl font-bold text-yellow-600 mt-2" data-testid="partial-frameworks">
                          {gapAnalysis.partialFrameworks}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                        <AlertTriangle className="text-yellow-600 h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-secondary-500">Non-Compliant</p>
                        <p className="text-3xl font-bold text-red-600 mt-2" data-testid="non-compliant-frameworks">
                          {gapAnalysis.nonCompliantFrameworks}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                        <XCircle className="text-red-600 h-6 w-6" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Compliance Frameworks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Framework Status */}
              <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-secondary-900 mb-6">Framework Compliance</h3>
                  
                  <div className="space-y-6">
                    {frameworks.map((framework: any) => {
                      const status = complianceStatus.find((s: any) => s.frameworkId === framework.id);
                      
                      return (
                        <div key={framework.id} className="border border-gray-200 rounded-lg p-4" data-testid={`framework-${framework.id}`}>
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(status?.status || 'unknown')}
                              <div>
                                <h4 className="font-medium text-secondary-900">{framework.name}</h4>
                                <p className="text-sm text-secondary-500">{framework.version}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-3">
                              <Badge className={getStatusColor(status?.status || 'unknown')} variant="secondary">
                                {status?.status?.replace('_', ' ').charAt(0).toUpperCase() + 
                                 status?.status?.replace('_', ' ').slice(1) || 'Unknown'}
                              </Badge>
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRunAssessment(framework.id)}
                                disabled={assessmentMutation.isPending}
                                data-testid={`assess-${framework.id}`}
                              >
                                <Play className="h-3 w-3 mr-1" />
                                {assessmentMutation.isPending ? 'Running...' : 'Assess'}
                              </Button>
                            </div>
                          </div>
                          
                          {status && (
                            <>
                              <div className="mb-3">
                                <div className="flex justify-between text-sm text-secondary-600 mb-1">
                                  <span>Implementation Progress</span>
                                  <span>{status.overallScore}%</span>
                                </div>
                                <Progress value={status.overallScore} className="h-2" />
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <span className="text-secondary-500">Implemented:</span>
                                  <span className="ml-2 font-medium text-green-600">{status.implementedControls}</span>
                                </div>
                                <div>
                                  <span className="text-secondary-500">Total Controls:</span>
                                  <span className="ml-2 font-medium text-secondary-900">{status.totalControls}</span>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Gap Analysis */}
              <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-secondary-900 mb-6">Gap Analysis</h3>
                  
                  {gapAnalysis?.criticalGaps?.length > 0 ? (
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium text-secondary-900 mb-3">Critical Gaps</h4>
                        <div className="space-y-2">
                          {gapAnalysis.criticalGaps.map((gap: any, index: number) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg" data-testid={`critical-gap-${index}`}>
                              <div>
                                <p className="font-medium text-red-900">{gap.gap}</p>
                                <p className="text-sm text-red-700">Affects {gap.frequency} framework(s)</p>
                              </div>
                              <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700">
                                <Settings className="h-3 w-3 mr-1" />
                                Fix
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {gapAnalysis.recommendedActions?.length > 0 && (
                        <div>
                          <h4 className="font-medium text-secondary-900 mb-3">Recommended Actions</h4>
                          <div className="space-y-2">
                            {gapAnalysis.recommendedActions.map((action: string, index: number) => (
                              <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 border border-blue-200 rounded-lg" data-testid={`recommendation-${index}`}>
                                <CheckCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                                <p className="text-blue-900">{action}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-secondary-500">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      <p>No critical gaps identified</p>
                      <p className="text-sm mt-1">Your compliance posture looks good!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Detailed Compliance Status */}
            <ComplianceStatus siteId={selectedSite} />
          </>
        )}
      </div>
    </div>
  );
}
