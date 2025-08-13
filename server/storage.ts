import { 
  type User, type InsertUser, type Site, type InsertSite,
  type SecurityRule, type InsertSecurityRule, type TrafficLog, type InsertTrafficLog,
  type AttackEvent, type InsertAttackEvent, type ComplianceFramework, type InsertComplianceFramework,
  type ComplianceStatus, type InsertComplianceStatus, type Alert, type InsertAlert,
  type MlModel, type InsertMlModel, type ThreatIntelFeed, type InsertThreatIntelFeed,
  type ThreatIndicator, type MarketplaceRule, type InsertMarketplaceRule, type MarketplaceAuthor
} from "@shared/schema";
import { nanoid } from "nanoid";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Site management
  getSites(): Promise<Site[]>;
  getSite(id: string): Promise<Site | undefined>;
  createSite(site: InsertSite): Promise<Site>;
  updateSite(id: string, site: Partial<InsertSite>): Promise<Site>;
  deleteSite(id: string): Promise<void>;

  // Security rules
  getSecurityRules(): Promise<SecurityRule[]>;
  getActiveSecurityRules(): Promise<SecurityRule[]>;
  getSecurityRule(id: string): Promise<SecurityRule | undefined>;
  createSecurityRule(rule: InsertSecurityRule): Promise<SecurityRule>;
  updateSecurityRule(id: string, rule: Partial<InsertSecurityRule>): Promise<SecurityRule>;
  deleteSecurityRule(id: string): Promise<void>;

  // Traffic logging
  logTraffic(log: InsertTrafficLog): Promise<TrafficLog>;
  getTrafficLogs(siteId?: string, limit?: number): Promise<TrafficLog[]>;
  getTrafficMetrics(siteId?: string, hours?: number): Promise<any>;

  // Attack events
  logAttackEvent(event: InsertAttackEvent): Promise<AttackEvent>;
  getAttackEvents(siteId?: string, limit?: number): Promise<AttackEvent[]>;
  getAttackMetrics(hours?: number): Promise<any>;

  // Compliance
  getComplianceFrameworks(): Promise<ComplianceFramework[]>;
  createComplianceFramework(framework: InsertComplianceFramework): Promise<ComplianceFramework>;
  getComplianceStatus(siteId?: string): Promise<ComplianceStatus[]>;
  updateComplianceStatus(status: InsertComplianceStatus): Promise<ComplianceStatus>;

  // Alerts
  getAlerts(limit?: number): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  markAlertAsRead(id: string): Promise<void>;
  getUnreadAlertCount(): Promise<number>;

  // ML Models
  getMlModels(): Promise<MlModel[]>;
  getActiveMlModels(): Promise<MlModel[]>;
  getMlModel(id: string): Promise<MlModel | undefined>;
  createMlModel(model: InsertMlModel): Promise<MlModel>;
  updateMlModel(id: string, model: Partial<InsertMlModel>): Promise<MlModel>;
  deleteMlModel(id: string): Promise<void>;

  // Threat Intelligence
  getThreatIntelFeeds(): Promise<ThreatIntelFeed[]>;
  getActiveThreatIntelFeeds(): Promise<ThreatIntelFeed[]>;
  getThreatIntelFeed(id: string): Promise<ThreatIntelFeed | undefined>;
  createThreatIntelFeed(feed: InsertThreatIntelFeed): Promise<ThreatIntelFeed>;
  updateThreatIntelFeed(id: string, feed: Partial<InsertThreatIntelFeed>): Promise<ThreatIntelFeed>;
  deleteThreatIntelFeed(id: string): Promise<void>;
  getThreatIndicators(feedId?: string): Promise<ThreatIndicator[]>;
  addThreatIndicator(indicator: Omit<ThreatIndicator, 'id'>): Promise<ThreatIndicator>;

  // Marketplace
  getMarketplaceRules(category?: string, search?: string): Promise<MarketplaceRule[]>;
  getMarketplaceRule(id: string): Promise<MarketplaceRule | undefined>;
  createMarketplaceRule(rule: InsertMarketplaceRule): Promise<MarketplaceRule>;
  updateMarketplaceRule(id: string, rule: Partial<InsertMarketplaceRule>): Promise<MarketplaceRule>;
  deleteMarketplaceRule(id: string): Promise<void>;
  installMarketplaceRule(ruleId: string): Promise<SecurityRule>;
  getMarketplaceAuthors(): Promise<MarketplaceAuthor[]>;
  getMarketplaceAuthor(id: string): Promise<MarketplaceAuthor | undefined>;
}

export class MemStorage implements IStorage {
  private users = new Map<string, User>();
  private sites = new Map<string, Site>();
  private securityRules = new Map<string, SecurityRule>();
  private trafficLogs = new Map<string, TrafficLog>();
  private attackEvents = new Map<string, AttackEvent>();
  private complianceFrameworks = new Map<string, ComplianceFramework>();
  private complianceStatus = new Map<string, ComplianceStatus>();
  private alerts = new Map<string, Alert>();
  private mlModels = new Map<string, MlModel>();
  private threatIntelFeeds = new Map<string, ThreatIntelFeed>();
  private threatIndicators = new Map<string, ThreatIndicator>();
  private marketplaceRules = new Map<string, MarketplaceRule>();
  private marketplaceAuthors = new Map<string, MarketplaceAuthor>();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Initialize default ML models
    const defaultMlModels: MlModel[] = [
      {
        id: nanoid(),
        name: "SQL Injection Detector",
        description: "Deep learning model trained to detect SQL injection attempts",
        version: "2.1.0",
        type: "classification",
        isActive: true,
        accuracy: 0.94,
        lastTrained: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        features: ["request_length", "special_chars", "sql_keywords", "param_count", "encoding_patterns"],
        threatCategories: ["sql_injection", "sqli_union", "sqli_blind"],
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "XSS Pattern Analyzer",
        description: "Advanced XSS detection using transformer-based models",
        version: "1.8.5",
        type: "classification",
        isActive: true,
        accuracy: 0.91,
        lastTrained: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        features: ["script_tags", "event_handlers", "javascript_patterns", "html_entities", "url_schemes"],
        threatCategories: ["xss_reflected", "xss_stored", "xss_dom"],
        createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "Anomaly Behavior Detector",
        description: "Unsupervised learning model for detecting unusual traffic patterns",
        version: "1.2.3",
        type: "anomaly_detection",
        isActive: true,
        accuracy: 0.87,
        lastTrained: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        features: ["request_frequency", "payload_size", "response_time", "error_rate", "geographic_distribution"],
        threatCategories: ["ddos", "data_exfiltration", "credential_stuffing"],
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      }
    ];

    defaultMlModels.forEach(model => {
      this.mlModels.set(model.id, model);
    });

    // Initialize default threat intel feeds
    const defaultThreatFeeds: ThreatIntelFeed[] = [
      {
        id: nanoid(),
        name: "Malicious IP Blocklist",
        provider: "Threat Intel Pro",
        feedUrl: "https://api.threatintelpro.com/v1/ips/malicious",
        feedType: "json",
        updateInterval: 30,
        isActive: true,
        lastUpdate: new Date(Date.now() - 60 * 60 * 1000),
        indicatorCount: 25463,
        createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "Known Bad Domains",
        provider: "CyberThreat Analytics",
        feedUrl: "https://feeds.cyberthreat.com/domains/malicious.csv",
        feedType: "csv",
        updateInterval: 120,
        isActive: true,
        lastUpdate: new Date(Date.now() - 2 * 60 * 60 * 1000),
        indicatorCount: 18920,
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "STIX Threat Intelligence",
        provider: "Global Cyber Defense",
        feedUrl: "https://threatfeed.globalcyber.org/stix2/",
        feedType: "stix",
        updateInterval: 60,
        isActive: true,
        lastUpdate: new Date(Date.now() - 30 * 60 * 1000),
        indicatorCount: 12350,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      }
    ];

    defaultThreatFeeds.forEach(feed => {
      this.threatIntelFeeds.set(feed.id, feed);
    });

    // Initialize marketplace authors
    const defaultAuthors: MarketplaceAuthor[] = [
      {
        id: nanoid(),
        name: "SecureGuard Team",
        email: "team@secureguard.com",
        organization: "SecureGuard Inc.",
        verified: true,
        rating: 4.9,
        rulesCount: 45,
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "CyberDefense Pro",
        email: "contact@cyberdefensepro.net",
        organization: "CyberDefense Professional Services",
        verified: true,
        rating: 4.7,
        rulesCount: 32,
        createdAt: new Date(Date.now() - 75 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "OpenSecurityProject",
        email: "maintainers@opensecurity.org",
        verified: true,
        rating: 4.8,
        rulesCount: 67,
        createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
      }
    ];

    defaultAuthors.forEach(author => {
      this.marketplaceAuthors.set(author.id, author);
    });

    // Initialize marketplace rules
    const authorIds = Array.from(this.marketplaceAuthors.keys());
    const defaultMarketplaceRules: MarketplaceRule[] = [
      {
        id: nanoid(),
        name: "Advanced SQL Injection Protection",
        description: "Comprehensive SQL injection detection with ML-enhanced pattern matching",
        ruleType: "sql_injection",
        pattern: `(?i)(\\.\\.|%2e%2e|\\.%2e|%2e\\.)|((union|select|insert|update|delete|drop|create|alter|exec|execute)\\s+(.*\\s+)?(from|into|where|set|values|table))|((\\')|(\\-\\-)|(%27)|(%2d%2d)|(;)|(\\|)|(\\*))`,
        action: "block",
        severity: "high",
        authorId: authorIds[0],
        authorName: "SecureGuard Team",
        version: "2.1.4",
        downloads: 15420,
        rating: 4.8,
        reviewCount: 127,
        price: 0,
        category: "Database Security",
        tags: ["sql-injection", "database", "security", "ml-enhanced"],
        isVerified: true,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "Zero-Day XSS Protection Suite",
        description: "Cutting-edge XSS protection using behavioral analysis and ML prediction",
        ruleType: "xss",
        pattern: `(?i)(<script[^>]*>.*?</script>)|(<iframe[^>]*>.*?</iframe>)|(javascript\\s*:)|(on\\w+\\s*=)|(eval\\s*\\()|(expression\\s*\\()`,
        action: "block",
        severity: "high",
        authorId: authorIds[1],
        authorName: "CyberDefense Pro",
        version: "1.9.2",
        downloads: 12850,
        rating: 4.9,
        reviewCount: 98,
        price: 299,
        category: "Web Security",
        tags: ["xss", "web-security", "zero-day", "ml-prediction"],
        isVerified: true,
        createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "Geolocation Threat Blocker",
        description: "Advanced geolocation-based blocking with threat intelligence integration",
        ruleType: "geo_block",
        pattern: `geoip:(CN|RU|KP|IR|SY)`,
        action: "block",
        severity: "medium",
        authorId: authorIds[2],
        authorName: "OpenSecurityProject",
        version: "1.5.0",
        downloads: 8940,
        rating: 4.6,
        reviewCount: 67,
        price: 0,
        category: "Access Control",
        tags: ["geoblocking", "threat-intel", "access-control"],
        isVerified: true,
        createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "Smart Bot Detection Engine",
        description: "AI-powered bot detection with CAPTCHA integration and behavioral analysis",
        ruleType: "bot_detection",
        pattern: `bot_score:>0.7`,
        action: "captcha",
        severity: "medium",
        authorId: authorIds[0],
        authorName: "SecureGuard Team",
        version: "3.2.1",
        downloads: 22100,
        rating: 4.7,
        reviewCount: 189,
        price: 199,
        category: "Bot Protection",
        tags: ["bot-detection", "captcha", "ai-powered", "behavioral-analysis"],
        isVerified: true,
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
      {
        id: nanoid(),
        name: "API Security Enforcer",
        description: "Complete API security suite with OAuth, JWT validation, and rate limiting",
        ruleType: "rate_limit",
        pattern: `api_rate_limit:100/min`,
        action: "block",
        severity: "medium",
        authorId: authorIds[1],
        authorName: "CyberDefense Pro",
        version: "2.0.8",
        downloads: 7320,
        rating: 4.5,
        reviewCount: 54,
        price: 399,
        category: "API Security",
        tags: ["api-security", "oauth", "jwt", "rate-limiting"],
        isVerified: true,
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      }
    ];

    defaultMarketplaceRules.forEach(rule => {
      this.marketplaceRules.set(rule.id, rule);
    });
  }

  // User management
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user: User = {
      id: nanoid(),
      ...insertUser,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  // Site management
  async getSites(): Promise<Site[]> {
    return Array.from(this.sites.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getSite(id: string): Promise<Site | undefined> {
    return this.sites.get(id);
  }

  async createSite(insertSite: InsertSite): Promise<Site> {
    const site: Site = {
      id: nanoid(),
      ...insertSite,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.sites.set(site.id, site);
    return site;
  }

  async updateSite(id: string, updateData: Partial<InsertSite>): Promise<Site> {
    const existingSite = this.sites.get(id);
    if (!existingSite) {
      throw new Error(`Site with id ${id} not found`);
    }
    const updatedSite: Site = {
      ...existingSite,
      ...updateData,
      updatedAt: new Date(),
    };
    this.sites.set(id, updatedSite);
    return updatedSite;
  }

  async deleteSite(id: string): Promise<void> {
    this.sites.delete(id);
  }

  // Security rules
  async getSecurityRules(): Promise<SecurityRule[]> {
    return Array.from(this.securityRules.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getActiveSecurityRules(): Promise<SecurityRule[]> {
    return Array.from(this.securityRules.values())
      .filter(rule => rule.isActive)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getSecurityRule(id: string): Promise<SecurityRule | undefined> {
    return this.securityRules.get(id);
  }

  async createSecurityRule(insertRule: InsertSecurityRule): Promise<SecurityRule> {
    const rule: SecurityRule = {
      id: nanoid(),
      ...insertRule,
      marketplaceRule: insertRule.marketplaceRule || false,
      createdAt: new Date(),
    };
    this.securityRules.set(rule.id, rule);
    return rule;
  }

  async updateSecurityRule(id: string, updateData: Partial<InsertSecurityRule>): Promise<SecurityRule> {
    const existingRule = this.securityRules.get(id);
    if (!existingRule) {
      throw new Error(`Security rule with id ${id} not found`);
    }
    const updatedRule: SecurityRule = {
      ...existingRule,
      ...updateData,
    };
    this.securityRules.set(id, updatedRule);
    return updatedRule;
  }

  async deleteSecurityRule(id: string): Promise<void> {
    this.securityRules.delete(id);
  }

  // Traffic logging
  async logTraffic(insertLog: InsertTrafficLog): Promise<TrafficLog> {
    const log: TrafficLog = {
      id: nanoid(),
      ...insertLog,
      timestamp: new Date(),
    };
    this.trafficLogs.set(log.id, log);
    return log;
  }

  async getTrafficLogs(siteId?: string, limit?: number): Promise<TrafficLog[]> {
    let logs = Array.from(this.trafficLogs.values());
    
    if (siteId) {
      logs = logs.filter(log => log.siteId === siteId);
    }
    
    logs = logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    if (limit) {
      logs = logs.slice(0, limit);
    }
    
    return logs;
  }

  async getTrafficMetrics(siteId?: string, hours = 24): Promise<any> {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    let logs = Array.from(this.trafficLogs.values())
      .filter(log => log.timestamp >= cutoffTime);
    
    if (siteId) {
      logs = logs.filter(log => log.siteId === siteId);
    }
    
    const totalRequests = logs.length;
    const blockedRequests = logs.filter(log => log.wasBlocked).length;
    const avgResponseTime = logs.reduce((sum, log) => sum + log.responseTime, 0) / (logs.length || 1);
    const uniqueIps = new Set(logs.map(log => log.clientIp)).size;
    
    return {
      totalRequests,
      blockedRequests,
      avgResponseTime: Math.round(avgResponseTime),
      uniqueIps,
    };
  }

  // Attack events
  async logAttackEvent(insertEvent: InsertAttackEvent): Promise<AttackEvent> {
    const event: AttackEvent = {
      id: nanoid(),
      ...insertEvent,
      timestamp: new Date(),
    };
    this.attackEvents.set(event.id, event);
    return event;
  }

  async getAttackEvents(siteId?: string, limit?: number): Promise<AttackEvent[]> {
    let events = Array.from(this.attackEvents.values());
    
    if (siteId) {
      events = events.filter(event => event.siteId === siteId);
    }
    
    events = events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    if (limit) {
      events = events.slice(0, limit);
    }
    
    return events;
  }

  async getAttackMetrics(hours = 24): Promise<any> {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    const events = Array.from(this.attackEvents.values())
      .filter(event => event.timestamp >= cutoffTime);
    
    const totalAttacks = events.length;
    const blockedAttacks = events.filter(event => event.wasBlocked).length;
    const attackTypes = events.reduce((acc: Record<string, number>, event) => {
      acc[event.attackType] = (acc[event.attackType] || 0) + 1;
      return acc;
    }, {});
    const severityDistribution = events.reduce((acc: Record<string, number>, event) => {
      acc[event.severity] = (acc[event.severity] || 0) + 1;
      return acc;
    }, {});
    
    return {
      totalAttacks,
      blockedAttacks,
      attackTypes,
      severityDistribution,
    };
  }

  // Compliance
  async getComplianceFrameworks(): Promise<ComplianceFramework[]> {
    return Array.from(this.complianceFrameworks.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createComplianceFramework(insertFramework: InsertComplianceFramework): Promise<ComplianceFramework> {
    const framework: ComplianceFramework = {
      id: nanoid(),
      ...insertFramework,
      createdAt: new Date(),
    };
    this.complianceFrameworks.set(framework.id, framework);
    return framework;
  }

  async getComplianceStatus(siteId?: string): Promise<ComplianceStatus[]> {
    let statuses = Array.from(this.complianceStatus.values());
    
    if (siteId) {
      statuses = statuses.filter(status => status.siteId === siteId);
    }
    
    return statuses;
  }

  async updateComplianceStatus(insertStatus: InsertComplianceStatus): Promise<ComplianceStatus> {
    const existingStatus = Array.from(this.complianceStatus.values())
      .find(s => s.siteId === insertStatus.siteId && s.frameworkId === insertStatus.frameworkId);
    
    if (existingStatus) {
      const updatedStatus: ComplianceStatus = {
        ...existingStatus,
        ...insertStatus,
        lastAssessment: new Date(),
      };
      this.complianceStatus.set(existingStatus.id, updatedStatus);
      return updatedStatus;
    } else {
      const newStatus: ComplianceStatus = {
        id: nanoid(),
        ...insertStatus,
        lastAssessment: new Date(),
      };
      this.complianceStatus.set(newStatus.id, newStatus);
      return newStatus;
    }
  }

  // Alerts
  async getAlerts(limit?: number): Promise<Alert[]> {
    let alerts = Array.from(this.alerts.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    if (limit) {
      alerts = alerts.slice(0, limit);
    }
    
    return alerts;
  }

  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    const alert: Alert = {
      id: nanoid(),
      ...insertAlert,
      createdAt: new Date(),
    };
    this.alerts.set(alert.id, alert);
    return alert;
  }

  async markAlertAsRead(id: string): Promise<void> {
    const alert = this.alerts.get(id);
    if (alert) {
      this.alerts.set(id, { ...alert, isRead: true });
    }
  }

  async getUnreadAlertCount(): Promise<number> {
    return Array.from(this.alerts.values()).filter(alert => !alert.isRead).length;
  }

  // ML Models
  async getMlModels(): Promise<MlModel[]> {
    return Array.from(this.mlModels.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getActiveMlModels(): Promise<MlModel[]> {
    return Array.from(this.mlModels.values())
      .filter(model => model.isActive)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getMlModel(id: string): Promise<MlModel | undefined> {
    return this.mlModels.get(id);
  }

  async createMlModel(insertModel: InsertMlModel): Promise<MlModel> {
    const model: MlModel = {
      id: nanoid(),
      ...insertModel,
      lastTrained: new Date(),
      createdAt: new Date(),
    };
    this.mlModels.set(model.id, model);
    return model;
  }

  async updateMlModel(id: string, updateData: Partial<InsertMlModel>): Promise<MlModel> {
    const existingModel = this.mlModels.get(id);
    if (!existingModel) {
      throw new Error(`ML Model with id ${id} not found`);
    }
    const updatedModel: MlModel = {
      ...existingModel,
      ...updateData,
    };
    this.mlModels.set(id, updatedModel);
    return updatedModel;
  }

  async deleteMlModel(id: string): Promise<void> {
    this.mlModels.delete(id);
  }

  // Threat Intelligence
  async getThreatIntelFeeds(): Promise<ThreatIntelFeed[]> {
    return Array.from(this.threatIntelFeeds.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getActiveThreatIntelFeeds(): Promise<ThreatIntelFeed[]> {
    return Array.from(this.threatIntelFeeds.values())
      .filter(feed => feed.isActive)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getThreatIntelFeed(id: string): Promise<ThreatIntelFeed | undefined> {
    return this.threatIntelFeeds.get(id);
  }

  async createThreatIntelFeed(insertFeed: InsertThreatIntelFeed): Promise<ThreatIntelFeed> {
    const feed: ThreatIntelFeed = {
      id: nanoid(),
      ...insertFeed,
      lastUpdate: new Date(),
      indicatorCount: 0,
      createdAt: new Date(),
    };
    this.threatIntelFeeds.set(feed.id, feed);
    return feed;
  }

  async updateThreatIntelFeed(id: string, updateData: Partial<InsertThreatIntelFeed>): Promise<ThreatIntelFeed> {
    const existingFeed = this.threatIntelFeeds.get(id);
    if (!existingFeed) {
      throw new Error(`Threat Intel Feed with id ${id} not found`);
    }
    const updatedFeed: ThreatIntelFeed = {
      ...existingFeed,
      ...updateData,
    };
    this.threatIntelFeeds.set(id, updatedFeed);
    return updatedFeed;
  }

  async deleteThreatIntelFeed(id: string): Promise<void> {
    this.threatIntelFeeds.delete(id);
  }

  async getThreatIndicators(feedId?: string): Promise<ThreatIndicator[]> {
    let indicators = Array.from(this.threatIndicators.values());
    
    if (feedId) {
      indicators = indicators.filter(indicator => indicator.feedId === feedId);
    }
    
    return indicators.sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());
  }

  async addThreatIndicator(insertIndicator: Omit<ThreatIndicator, 'id'>): Promise<ThreatIndicator> {
    const indicator: ThreatIndicator = {
      id: nanoid(),
      ...insertIndicator,
    };
    this.threatIndicators.set(indicator.id, indicator);
    
    // Update feed indicator count
    const feed = this.threatIntelFeeds.get(indicator.feedId);
    if (feed) {
      feed.indicatorCount += 1;
      this.threatIntelFeeds.set(feed.id, feed);
    }
    
    return indicator;
  }

  // Marketplace
  async getMarketplaceRules(category?: string, search?: string): Promise<MarketplaceRule[]> {
    let rules = Array.from(this.marketplaceRules.values());
    
    if (category) {
      rules = rules.filter(rule => rule.category.toLowerCase().includes(category.toLowerCase()));
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      rules = rules.filter(rule => 
        rule.name.toLowerCase().includes(searchLower) ||
        rule.description.toLowerCase().includes(searchLower) ||
        rule.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }
    
    return rules.sort((a, b) => b.downloads - a.downloads);
  }

  async getMarketplaceRule(id: string): Promise<MarketplaceRule | undefined> {
    return this.marketplaceRules.get(id);
  }

  async createMarketplaceRule(insertRule: InsertMarketplaceRule): Promise<MarketplaceRule> {
    const rule: MarketplaceRule = {
      id: nanoid(),
      ...insertRule,
      downloads: 0,
      rating: 0,
      reviewCount: 0,
      isVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.marketplaceRules.set(rule.id, rule);
    return rule;
  }

  async updateMarketplaceRule(id: string, updateData: Partial<InsertMarketplaceRule>): Promise<MarketplaceRule> {
    const existingRule = this.marketplaceRules.get(id);
    if (!existingRule) {
      throw new Error(`Marketplace rule with id ${id} not found`);
    }
    const updatedRule: MarketplaceRule = {
      ...existingRule,
      ...updateData,
      updatedAt: new Date(),
    };
    this.marketplaceRules.set(id, updatedRule);
    return updatedRule;
  }

  async deleteMarketplaceRule(id: string): Promise<void> {
    this.marketplaceRules.delete(id);
  }

  async installMarketplaceRule(ruleId: string): Promise<SecurityRule> {
    const marketplaceRule = this.marketplaceRules.get(ruleId);
    if (!marketplaceRule) {
      throw new Error(`Marketplace rule with id ${ruleId} not found`);
    }

    // Convert marketplace rule to security rule
    const securityRule: SecurityRule = {
      id: nanoid(),
      name: marketplaceRule.name,
      description: marketplaceRule.description,
      ruleType: marketplaceRule.ruleType,
      pattern: marketplaceRule.pattern,
      action: marketplaceRule.action,
      isActive: true,
      severity: marketplaceRule.severity,
      marketplaceRule: true,
      authorId: marketplaceRule.authorId,
      createdAt: new Date(),
    };

    this.securityRules.set(securityRule.id, securityRule);

    // Update download count
    marketplaceRule.downloads += 1;
    this.marketplaceRules.set(ruleId, marketplaceRule);

    return securityRule;
  }

  async getMarketplaceAuthors(): Promise<MarketplaceAuthor[]> {
    return Array.from(this.marketplaceAuthors.values()).sort((a, b) => b.rating - a.rating);
  }

  async getMarketplaceAuthor(id: string): Promise<MarketplaceAuthor | undefined> {
    return this.marketplaceAuthors.get(id);
  }
}

export const storage = new MemStorage();