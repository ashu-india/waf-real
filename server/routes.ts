import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { wafService } from "./services/waf";
import { complianceService } from "./services/compliance";
import { createDemoApp } from "./demo-app";
import { insertSiteSchema, insertSecurityRuleSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Initialize compliance frameworks
  await complianceService.initializeFrameworks();

  // Initialize default security rules
  await initializeDefaultSecurityRules();

  // Initialize default demo site
  await initializeDemoSite();

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    // Send initial data
    ws.send(JSON.stringify({
      type: 'connection',
      message: 'Connected to WAF real-time feed'
    }));
  });

  // Broadcast function for real-time updates
  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  // Store broadcast function globally for use in services
  (global as any).wafBroadcast = broadcast;

  // Dashboard API routes
  app.get('/api/dashboard/metrics', async (req, res) => {
    try {
      const hours = parseInt(req.query.hours as string) || 24;
      const trafficMetrics = await storage.getTrafficMetrics(undefined, hours);
      const attackMetrics = await storage.getAttackMetrics(hours);
      const sites = await storage.getSites();
      const unreadAlerts = await storage.getUnreadAlertCount();

      res.json({
        traffic: trafficMetrics,
        attacks: attackMetrics,
        sites: {
          total: sites.length,
          active: sites.filter(s => s.isActive).length
        },
        alerts: {
          unread: unreadAlerts
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch dashboard metrics' });
    }
  });

  // Sites management
  app.get('/api/sites', async (req, res) => {
    try {
      const sites = await storage.getSites();
      
      // Get metrics for each site
      const sitesWithMetrics = await Promise.all(
        sites.map(async (site) => {
          const metrics = await storage.getTrafficMetrics(site.id, 24);
          const attackEvents = await storage.getAttackEvents(site.id, 10);
          
          return {
            ...site,
            metrics: {
              requests: metrics.totalRequests || 0,
              blocked: metrics.blockedRequests || 0,
              avgResponseTime: Math.round(metrics.avgResponseTime || 0),
              uptime: 99.9 // Would calculate from actual uptime data
            },
            recentAttacks: attackEvents.length
          };
        })
      );

      res.json(sitesWithMetrics);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch sites' });
    }
  });

  app.post('/api/sites', async (req, res) => {
    try {
      const siteData = insertSiteSchema.parse(req.body);
      const site = await storage.createSite(siteData);
      
      // Create compliance assessments for new site
      const frameworks = await storage.getComplianceFrameworks();
      for (const framework of frameworks) {
        await complianceService.assessCompliance(site.id, framework.id);
      }

      broadcast({
        type: 'site_added',
        data: site
      });

      res.json(site);
    } catch (error) {
      res.status(400).json({ error: 'Invalid site data' });
    }
  });

  app.put('/api/sites/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const site = await storage.updateSite(id, updateData);
      
      // Refresh WAF rules if security level changed
      if (updateData.securityLevel) {
        await wafService.refreshSecurityRules();
      }

      res.json(site);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update site' });
    }
  });

  app.delete('/api/sites/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSite(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete site' });
    }
  });

  // Security rules management
  app.get('/api/security-rules', async (req, res) => {
    try {
      const rules = await storage.getSecurityRules();
      res.json(rules);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch security rules' });
    }
  });

  app.post('/api/security-rules', async (req, res) => {
    try {
      const ruleData = insertSecurityRuleSchema.parse(req.body);
      const rule = await storage.createSecurityRule(ruleData);
      
      // Refresh WAF rules
      await wafService.refreshSecurityRules();

      res.json(rule);
    } catch (error) {
      res.status(400).json({ error: 'Invalid rule data' });
    }
  });

  app.put('/api/security-rules/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const rule = await storage.updateSecurityRule(id, updateData);
      
      // Refresh WAF rules
      await wafService.refreshSecurityRules();

      broadcast({
        type: 'rule_updated',
        data: rule
      });

      res.json(rule);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update rule' });
    }
  });

  app.delete('/api/security-rules/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSecurityRule(id);
      
      // Refresh WAF rules
      await wafService.refreshSecurityRules();

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete rule' });
    }
  });

  // Traffic logs and analytics
  app.get('/api/traffic-logs', async (req, res) => {
    try {
      const siteId = req.query.siteId as string;
      const limit = parseInt(req.query.limit as string) || 100;
      const logs = await storage.getTrafficLogs(siteId, limit);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch traffic logs' });
    }
  });

  app.get('/api/attack-events', async (req, res) => {
    try {
      const siteId = req.query.siteId as string;
      const limit = parseInt(req.query.limit as string) || 50;
      const events = await storage.getAttackEvents(siteId, limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch attack events' });
    }
  });

  // Advanced WAF Features
  
  // ML Models management
  app.get('/api/ml-models', async (req, res) => {
    try {
      const models = await storage.getMlModels();
      res.json(models);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch ML models' });
    }
  });

  app.post('/api/ml-models', async (req, res) => {
    try {
      const model = await storage.createMlModel(req.body);
      res.json(model);
    } catch (error) {
      res.status(400).json({ error: 'Failed to create ML model' });
    }
  });

  app.put('/api/ml-models/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const model = await storage.updateMlModel(id, req.body);
      res.json(model);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update ML model' });
    }
  });

  // Threat Intelligence management
  app.get('/api/threat-intel/feeds', async (req, res) => {
    try {
      const feeds = await storage.getThreatIntelFeeds();
      res.json(feeds);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch threat intelligence feeds' });
    }
  });

  app.post('/api/threat-intel/feeds', async (req, res) => {
    try {
      const feed = await storage.createThreatIntelFeed(req.body);
      res.json(feed);
    } catch (error) {
      res.status(400).json({ error: 'Failed to create threat intel feed' });
    }
  });

  app.get('/api/threat-intel/indicators', async (req, res) => {
    try {
      const feedId = req.query.feedId as string;
      const indicators = await storage.getThreatIndicators(feedId);
      res.json(indicators);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch threat indicators' });
    }
  });

  // WAF Marketplace
  app.get('/api/marketplace/rules', async (req, res) => {
    try {
      const category = req.query.category as string;
      const search = req.query.search as string;
      const rules = await storage.getMarketplaceRules(category, search);
      res.json(rules);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch marketplace rules' });
    }
  });

  app.get('/api/marketplace/rules/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const rule = await storage.getMarketplaceRule(id);
      if (!rule) {
        return res.status(404).json({ error: 'Rule not found' });
      }
      res.json(rule);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch marketplace rule' });
    }
  });

  app.post('/api/marketplace/rules/:id/install', async (req, res) => {
    try {
      const { id } = req.params;
      const installedRule = await storage.installMarketplaceRule(id);
      
      // Refresh WAF rules
      await wafService.refreshSecurityRules();

      broadcast({
        type: 'rule_installed',
        data: installedRule
      });

      res.json(installedRule);
    } catch (error) {
      res.status(400).json({ error: 'Failed to install marketplace rule' });
    }
  });

  app.get('/api/marketplace/authors', async (req, res) => {
    try {
      const authors = await storage.getMarketplaceAuthors();
      res.json(authors);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch marketplace authors' });
    }
  });

  // Geolocation and country management
  app.get('/api/geolocation/countries', async (req, res) => {
    try {
      // This would normally come from a geolocation service
      const countries = [
        { code: 'US', name: 'United States' },
        { code: 'CN', name: 'China' },
        { code: 'RU', name: 'Russia' },
        { code: 'DE', name: 'Germany' },
        { code: 'GB', name: 'United Kingdom' },
        { code: 'FR', name: 'France' },
        { code: 'JP', name: 'Japan' },
        { code: 'CA', name: 'Canada' },
        { code: 'BR', name: 'Brazil' },
        { code: 'IN', name: 'India' },
      ];
      res.json(countries);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch countries' });
    }
  });

  // Advanced analytics and metrics
  app.get('/api/analytics/advanced-metrics', async (req, res) => {
    try {
      const siteId = req.query.siteId as string;
      const hours = parseInt(req.query.hours as string) || 24;
      const metrics = await wafService.getSecurityMetrics(siteId, hours);
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch advanced metrics' });
    }
  });

  // Bot management
  app.get('/api/bot-management/blocked-ips', async (req, res) => {
    try {
      const blockedIPs = wafService.getBlockedIPs();
      res.json(blockedIPs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch blocked IPs' });
    }
  });

  app.post('/api/bot-management/block-ip', async (req, res) => {
    try {
      const { ip } = req.body;
      await wafService.blockIP(ip);
      
      broadcast({
        type: 'ip_blocked',
        data: { ip }
      });

      res.json({ success: true, message: `IP ${ip} blocked successfully` });
    } catch (error) {
      res.status(400).json({ error: 'Failed to block IP' });
    }
  });

  app.post('/api/bot-management/unblock-ip', async (req, res) => {
    try {
      const { ip } = req.body;
      await wafService.unblockIP(ip);
      
      broadcast({
        type: 'ip_unblocked',
        data: { ip }
      });

      res.json({ success: true, message: `IP ${ip} unblocked successfully` });
    } catch (error) {
      res.status(400).json({ error: 'Failed to unblock IP' });
    }
  });

  // Compliance management
  app.get('/api/compliance/frameworks', async (req, res) => {
    try {
      const frameworks = await storage.getComplianceFrameworks();
      res.json(frameworks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch compliance frameworks' });
    }
  });

  app.get('/api/compliance/status', async (req, res) => {
    try {
      const siteId = req.query.siteId as string;
      const status = await storage.getComplianceStatus(siteId);
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch compliance status' });
    }
  });

  app.post('/api/compliance/assess/:siteId/:frameworkId', async (req, res) => {
    try {
      const { siteId, frameworkId } = req.params;
      const assessment = await complianceService.assessCompliance(siteId, frameworkId);
      res.json(assessment);
    } catch (error) {
      res.status(500).json({ error: 'Failed to perform compliance assessment' });
    }
  });

  app.get('/api/compliance/gap-analysis/:siteId', async (req, res) => {
    try {
      const { siteId } = req.params;
      const analysis = await complianceService.getComplianceGapAnalysis(siteId);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: 'Failed to perform gap analysis' });
    }
  });

  // Alerts management
  app.get('/api/alerts', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const alerts = await storage.getAlerts(limit);
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch alerts' });
    }
  });

  app.put('/api/alerts/:id/read', async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markAlertAsRead(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to mark alert as read' });
    }
  });

  // WAF proxy routes - these should be at the end
  app.get('/api/sites/:id/proxy-config', async (req, res) => {
    try {
      const { id } = req.params;
      const site = await storage.getSite(id);
      
      if (!site) {
        return res.status(404).json({ error: 'Site not found' });
      }

      res.json({
        siteId: site.id,
        name: site.name,
        proxyUrl: `http://localhost:8080/${site.id}`,
        targetUrl: site.targetUrl,
        isActive: site.isActive,
        securityLevel: site.securityLevel
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get proxy config' });
    }
  });

  // Dynamic WAF proxy routes for each site
  const sites = await storage.getSites();
  for (const site of sites.filter(s => s.isActive)) {
    const proxy = wafService.createProxy({
      target: site.targetUrl,
      siteId: site.id,
      securityLevel: site.securityLevel
    });

    app.use(`/${site.id}`, proxy);
    console.log(`WAF proxy configured for ${site.name} at /${site.id} -> ${site.targetUrl}`);
  }

  // Demo app server
  const demoApp = createDemoApp();
  const demoPort = 3000;
  
  demoApp.listen(demoPort, '0.0.0.0', () => {
    console.log(`Demo application running on port ${demoPort}`);
  });

  return httpServer;
}

async function initializeDefaultSecurityRules() {
  try {
    const existingRules = await storage.getSecurityRules();
    
    if (existingRules.length === 0) {
      const defaultRules = [
        {
          name: 'SQL Injection Protection',
          description: 'Blocks common SQL injection patterns',
          ruleType: 'sql_injection',
          pattern: '(union|select|insert|update|delete|drop|create|alter|exec|execute)',
          action: 'block',
          isActive: true,
          severity: 'high'
        },
        {
          name: 'XSS Protection',
          description: 'Prevents cross-site scripting attacks',
          ruleType: 'xss',
          pattern: '(<script|javascript:|on\\w+\\s*=)',
          action: 'block',
          isActive: true,
          severity: 'high'
        },
        {
          name: 'CSRF Protection',
          description: 'Cross-site request forgery protection',
          ruleType: 'csrf',
          pattern: '',
          action: 'block',
          isActive: true,
          severity: 'medium'
        },
        {
          name: 'Path Traversal Protection',
          description: 'Prevents directory traversal attacks',
          ruleType: 'path_traversal',
          pattern: '(\\.\\.|%2e%2e|%252e%252e)',
          action: 'block',
          isActive: true,
          severity: 'high'
        },
        {
          name: 'Suspicious User Agent Detection',
          description: 'Blocks known malicious user agents',
          ruleType: 'suspicious_user_agent',
          pattern: '(sqlmap|nikto|nmap|scanner|bot)',
          action: 'block',
          isActive: true,
          severity: 'medium'
        }
      ];

      for (const rule of defaultRules) {
        await storage.createSecurityRule(rule);
      }

      console.log('Default security rules initialized');
    }
  } catch (error) {
    console.error('Failed to initialize default security rules:', error);
  }
}

async function initializeDemoSite() {
  try {
    const existingSites = await storage.getSites();
    const demoSiteExists = existingSites.some(site => site.name === 'Demo Application');
    
    if (!demoSiteExists) {
      const demoSite = {
        name: 'Demo Application',
        url: 'localhost:8080/demo',
        targetUrl: 'http://localhost:3000',
        isActive: true,
        securityLevel: 'high'
      };

      await storage.createSite(demoSite);
      console.log('Demo site initialized');
    }
  } catch (error) {
    console.error('Failed to initialize demo site:', error);
  }
}
