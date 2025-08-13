import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Edit, Trash2, Shield, Code, Globe, Activity } from "lucide-react";

export default function SecurityRules() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);
  const [newRule, setNewRule] = useState({
    name: '',
    description: '',
    ruleType: '',
    pattern: '',
    action: 'block',
    severity: 'medium',
    isActive: true
  });

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['/api/security-rules'],
  });

  const createRuleMutation = useMutation({
    mutationFn: async (ruleData: any) => {
      const response = await apiRequest('POST', '/api/security-rules', ruleData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/security-rules'] });
      setIsAddDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Security rule created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create security rule",
        variant: "destructive",
      });
    },
  });

  const updateRuleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest('PUT', `/api/security-rules/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/security-rules'] });
      setEditingRule(null);
      toast({
        title: "Success",
        description: "Security rule updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update security rule",
        variant: "destructive",
      });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest('DELETE', `/api/security-rules/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/security-rules'] });
      toast({
        title: "Success",
        description: "Security rule deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete security rule",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setNewRule({
      name: '',
      description: '',
      ruleType: '',
      pattern: '',
      action: 'block',
      severity: 'medium',
      isActive: true
    });
  };

  const handleCreateRule = () => {
    if (!newRule.name || !newRule.ruleType) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createRuleMutation.mutate(newRule);
  };

  const handleUpdateRule = (rule: any) => {
    updateRuleMutation.mutate({
      id: rule.id,
      data: rule
    });
  };

  const handleToggleRule = (rule: any) => {
    handleUpdateRule({
      ...rule,
      isActive: !rule.isActive
    });
  };

  const handleDeleteRule = (id: string) => {
    if (confirm('Are you sure you want to delete this security rule?')) {
      deleteRuleMutation.mutate(id);
    }
  };

  const getRuleTypeIcon = (type: string) => {
    switch (type) {
      case 'sql_injection':
        return <Code className="h-4 w-4" />;
      case 'xss':
        return <Globe className="h-4 w-4" />;
      case 'csrf':
        return <Shield className="h-4 w-4" />;
      case 'ddos':
      case 'rate_limit':
        return <Activity className="h-4 w-4" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'critical':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const ruleTypes = [
    { value: 'sql_injection', label: 'SQL Injection' },
    { value: 'xss', label: 'Cross-Site Scripting (XSS)' },
    { value: 'csrf', label: 'Cross-Site Request Forgery (CSRF)' },
    { value: 'path_traversal', label: 'Path Traversal' },
    { value: 'suspicious_user_agent', label: 'Suspicious User Agent' },
    { value: 'rate_limit', label: 'Rate Limiting' },
    { value: 'custom', label: 'Custom Pattern' }
  ];

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-secondary-900">Security Rules Management</h3>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary-500 text-white hover:bg-primary-600 flex items-center space-x-2" data-testid="add-rule-button">
                <Plus className="h-4 w-4" />
                <span>Add Rule</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Security Rule</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Rule Name</Label>
                  <Input
                    id="name"
                    value={newRule.name}
                    onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                    placeholder="SQL Injection Protection"
                    data-testid="rule-name-input"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newRule.description}
                    onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
                    placeholder="Blocks common SQL injection patterns"
                    data-testid="rule-description-input"
                  />
                </div>
                
                <div>
                  <Label htmlFor="ruleType">Rule Type</Label>
                  <Select value={newRule.ruleType} onValueChange={(value) => setNewRule({ ...newRule, ruleType: value })}>
                    <SelectTrigger data-testid="rule-type-select">
                      <SelectValue placeholder="Select rule type" />
                    </SelectTrigger>
                    <SelectContent>
                      {ruleTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="pattern">Pattern (Regex)</Label>
                  <Input
                    id="pattern"
                    value={newRule.pattern}
                    onChange={(e) => setNewRule({ ...newRule, pattern: e.target.value })}
                    placeholder="(union|select|insert|update|delete)"
                    className="font-mono"
                    data-testid="rule-pattern-input"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="action">Action</Label>
                    <Select value={newRule.action} onValueChange={(value) => setNewRule({ ...newRule, action: value })}>
                      <SelectTrigger data-testid="rule-action-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="block">Block</SelectItem>
                        <SelectItem value="warn">Warn</SelectItem>
                        <SelectItem value="log">Log Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="severity">Severity</Label>
                    <Select value={newRule.severity} onValueChange={(value) => setNewRule({ ...newRule, severity: value })}>
                      <SelectTrigger data-testid="rule-severity-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={newRule.isActive}
                    onCheckedChange={(checked) => setNewRule({ ...newRule, isActive: checked })}
                  />
                  <Label htmlFor="isActive">Active</Label>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateRule} 
                    disabled={createRuleMutation.isPending}
                    data-testid="save-rule-button"
                  >
                    {createRuleMutation.isPending ? 'Creating...' : 'Create Rule'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                    <div className="h-3 bg-gray-200 rounded w-32"></div>
                  </div>
                  <div className="h-6 w-12 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : rules.length === 0 ? (
          <div className="text-center py-8 text-secondary-500">
            <Shield className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No security rules configured</p>
            <p className="text-sm mt-1">Create your first security rule to start protecting your sites</p>
          </div>
        ) : (
          <div className="space-y-4">
            {rules.map((rule: any) => (
              <div key={rule.id} className="border border-gray-200 rounded-lg p-4" data-testid={`rule-${rule.id}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      rule.isActive ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      <div className={rule.isActive ? 'text-green-600' : 'text-gray-400'}>
                        {getRuleTypeIcon(rule.ruleType)}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-secondary-900">{rule.name}</h4>
                      <p className="text-sm text-secondary-500">{rule.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Badge variant="secondary" className={getSeverityColor(rule.severity)}>
                      {rule.severity.charAt(0).toUpperCase() + rule.severity.slice(1)}
                    </Badge>
                    
                    <Badge variant={rule.action === 'block' ? 'destructive' : 'secondary'}>
                      {rule.action.charAt(0).toUpperCase() + rule.action.slice(1)}
                    </Badge>
                    
                    <Switch
                      checked={rule.isActive}
                      onCheckedChange={() => handleToggleRule(rule)}
                      disabled={updateRuleMutation.isPending}
                      data-testid={`toggle-rule-${rule.id}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Rule Type</label>
                    <div className="mt-1 text-sm text-secondary-900">
                      {ruleTypes.find(t => t.value === rule.ruleType)?.label || rule.ruleType}
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-secondary-700">Pattern</label>
                    <div className="mt-1 text-sm font-mono bg-gray-50 p-2 rounded border overflow-x-auto">
                      {rule.pattern || 'No pattern specified'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="text-sm text-secondary-500">
                    Created: {new Date(rule.createdAt).toLocaleDateString()}
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingRule(rule)}
                      data-testid={`edit-rule-${rule.id}`}
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteRule(rule.id)}
                      disabled={deleteRuleMutation.isPending}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      data-testid={`delete-rule-${rule.id}`}
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
