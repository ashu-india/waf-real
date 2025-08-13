import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import SiteManagement from "@/components/sites/site-management";
import StatusBar from "@/components/layout/status-bar";
import { Plus, Globe, Settings, Trash2, Play, Pause } from "lucide-react";

export default function Sites() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newSite, setNewSite] = useState({
    name: '',
    url: '',
    targetUrl: '',
    securityLevel: 'medium'
  });

  const { data: sites = [], isLoading } = useQuery({
    queryKey: ['/api/sites'],
    refetchInterval: 30000,
  });

  const createSiteMutation = useMutation({
    mutationFn: async (siteData: any) => {
      const response = await apiRequest('POST', '/api/sites', siteData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sites'] });
      setIsAddDialogOpen(false);
      setNewSite({ name: '', url: '', targetUrl: '', securityLevel: 'medium' });
      toast({
        title: "Success",
        description: "Site added successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add site",
        variant: "destructive",
      });
    },
  });

  const updateSiteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest('PUT', `/api/sites/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sites'] });
      toast({
        title: "Success",
        description: "Site updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update site",
        variant: "destructive",
      });
    },
  });

  const deleteSiteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/sites/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sites'] });
      toast({
        title: "Success",
        description: "Site deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete site",
        variant: "destructive",
      });
    },
  });

  const handleAddSite = () => {
    if (!newSite.name || !newSite.url || !newSite.targetUrl) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createSiteMutation.mutate(newSite);
  };

  const handleToggleActive = (site: any) => {
    updateSiteMutation.mutate({
      id: site.id,
      data: { isActive: !site.isActive }
    });
  };

  const handleDeleteSite = (id: string) => {
    if (confirm('Are you sure you want to delete this site?')) {
      deleteSiteMutation.mutate(id);
    }
  };

  const getSecurityLevelColor = (level: string) => {
    switch (level) {
      case 'low':
        return 'bg-yellow-100 text-yellow-800';
      case 'medium':
        return 'bg-blue-100 text-blue-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="pt-20 min-h-screen bg-gray-50">
      <StatusBar />
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Site Management</h1>
            <p className="text-gray-600 mt-1">Manage and monitor your protected sites</p>
          </div>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary-500 text-white hover:bg-primary-600 flex items-center space-x-2" data-testid="add-site-button">
                <Plus className="h-4 w-4" />
                <span>Add Site</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Site</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Site Name</Label>
                  <Input
                    id="name"
                    value={newSite.name}
                    onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                    placeholder="My Application"
                    data-testid="site-name-input"
                  />
                </div>
                
                <div>
                  <Label htmlFor="url">Public URL</Label>
                  <Input
                    id="url"
                    value={newSite.url}
                    onChange={(e) => setNewSite({ ...newSite, url: e.target.value })}
                    placeholder="myapp.example.com"
                    data-testid="site-url-input"
                  />
                </div>
                
                <div>
                  <Label htmlFor="targetUrl">Target URL</Label>
                  <Input
                    id="targetUrl"
                    value={newSite.targetUrl}
                    onChange={(e) => setNewSite({ ...newSite, targetUrl: e.target.value })}
                    placeholder="http://localhost:3000"
                    data-testid="site-target-input"
                  />
                </div>
                
                <div>
                  <Label htmlFor="securityLevel">Security Level</Label>
                  <Select value={newSite.securityLevel} onValueChange={(value) => setNewSite({ ...newSite, securityLevel: value })}>
                    <SelectTrigger data-testid="security-level-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddSite} 
                    disabled={createSiteMutation.isPending}
                    data-testid="save-site-button"
                  >
                    {createSiteMutation.isPending ? 'Adding...' : 'Add Site'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-20 bg-gray-200 rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : sites.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Globe className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No sites configured</h3>
              <p className="text-gray-600 mb-6">Get started by adding your first site to protect with the WAF</p>
              <Button 
                onClick={() => setIsAddDialogOpen(true)}
                className="bg-primary-500 text-white hover:bg-primary-600"
              >
                Add Your First Site
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sites.map((site: any) => (
              <Card key={site.id} className="bg-white rounded-xl shadow-sm border border-gray-200" data-testid={`site-card-${site.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        site.isActive ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        <Globe className={`h-5 w-5 ${
                          site.isActive ? 'text-green-600' : 'text-gray-400'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{site.name}</h3>
                        <p className="text-sm text-gray-500">{site.url}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        site.isActive ? 'bg-green-500' : 'bg-gray-400'
                      }`}></div>
                      <span className={`text-sm font-medium ${
                        site.isActive ? 'text-green-600' : 'text-gray-500'
                      }`}>
                        {site.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Target:</span>
                      <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">{site.targetUrl}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Security Level:</span>
                      <Badge className={getSecurityLevelColor(site.securityLevel)} variant="secondary">
                        {site.securityLevel.charAt(0).toUpperCase() + site.securityLevel.slice(1)}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-center border-t pt-4 mb-4">
                    <div>
                      <p className="text-lg font-semibold text-gray-900">{site.metrics?.requests || 0}</p>
                      <p className="text-xs text-gray-500">Requests</p>
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-red-600">{site.metrics?.blocked || 0}</p>
                      <p className="text-xs text-gray-500">Blocked</p>
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-green-600">{site.metrics?.uptime || 99.9}%</p>
                      <p className="text-xs text-gray-500">Uptime</p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(site)}
                        disabled={updateSiteMutation.isPending}
                        data-testid={`toggle-site-${site.id}`}
                      >
                        {site.isActive ? (
                          <>
                            <Pause className="h-3 w-3 mr-1" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 mr-1" />
                            Activate
                          </>
                        )}
                      </Button>
                      
                      <Button size="sm" variant="outline" data-testid={`configure-site-${site.id}`}>
                        <Settings className="h-3 w-3 mr-1" />
                        Configure
                      </Button>
                    </div>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteSite(site.id)}
                      disabled={deleteSiteMutation.isPending}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      data-testid={`delete-site-${site.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-8">
          <SiteManagement />
        </div>
      </div>
    </div>
  );
}
