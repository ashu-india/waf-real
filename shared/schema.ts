import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Base types for in-memory database
export interface User {
  id: string;
  username: string;
  password: string;
  role: string;
  createdAt: Date;
}

export interface Site {
  id: string;
  name: string;
  url: string;
  targetUrl: string;
  isActive: boolean;
  securityLevel: string;
  geoBlocking: GeoBlockingConfig;
  apiSecurity: ApiSecurityConfig;
  botProtection: BotProtectionConfig;
  createdAt: Date;
  updatedAt: Date;
}

export interface GeoBlockingConfig {
  enabled: boolean;
  blockedCountries: string[];
  allowedCountries: string[];
  mode: 'block' | 'allow'; // block mode blocks countries in blockedCountries, allow mode only allows allowedCountries
}

export interface ApiSecurityConfig {
  enabled: boolean;
  oauthValidation: boolean;
  jwtValidation: boolean;
  apiKeyValidation: boolean;
  rateLimiting: {
    enabled: boolean;
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

export interface BotProtectionConfig {
  enabled: boolean;
  captchaEnabled: boolean;
  captchaThreshold: number; // score threshold (0-1)
  behaviorAnalysis: boolean;
  challengeMode: 'captcha' | 'javascript' | 'both';
}

export interface SecurityRule {
  id: string;
  name: string;
  description?: string;
  ruleType: string; // sql_injection, xss, csrf, ddos, rate_limit, ml_threat, geo_block, bot_detection
  pattern: string;
  action: string; // block, warn, log, captcha
  isActive: boolean;
  severity: string; // low, medium, high, critical
  mlModelId?: string; // for ML-based rules
  confidence?: number; // ML confidence threshold
  threatIntelSource?: string; // external threat intel feed
  marketplaceRule: boolean; // if rule came from marketplace
  authorId?: string; // marketplace rule author
  downloads?: number; // marketplace download count
  rating?: number; // marketplace rating
  createdAt: Date;
}

export interface TrafficLog {
  id: string;
  siteId: string;
  clientIp: string;
  method: string;
  path: string;
  userAgent?: string;
  statusCode: number;
  responseTime: number;
  requestSize: number;
  responseSize: number;
  wasBlocked: boolean;
  threatType?: string;
  ruleTriggered?: string;
  requestHeaders?: Record<string, any>;
  requestBody?: string;
  geoLocation?: GeoLocation;
  botScore?: number; // 0-1, higher is more bot-like
  mlThreatScore?: number; // 0-1, higher is more threatening
  timestamp: Date;
}

export interface GeoLocation {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  lat: number;
  lng: number;
  timezone: string;
}

export interface AttackEvent {
  id: string;
  siteId: string;
  clientIp: string;
  attackType: string;
  severity: string;
  description: string;
  payload?: string;
  ruleTriggered?: string;
  wasBlocked: boolean;
  geoLocation?: GeoLocation;
  mlPrediction?: MlPrediction;
  threatIntelMatch?: ThreatIntelMatch;
  botAnalysis?: BotAnalysis;
  timestamp: Date;
}

export interface MlPrediction {
  modelId: string;
  confidence: number;
  features: Record<string, number>;
  prediction: 'benign' | 'malicious';
  threatCategory?: string;
}

export interface ThreatIntelMatch {
  feedId: string;
  feedName: string;
  indicatorType: 'ip' | 'domain' | 'hash' | 'pattern';
  indicator: string;
  confidence: number;
  lastSeen: Date;
  description?: string;
}

export interface BotAnalysis {
  score: number; // 0-1, higher is more bot-like
  factors: string[];
  behaviorPattern?: string;
  deviceFingerprint?: string;
  challengeRequired: boolean;
  challengeType?: 'captcha' | 'javascript';
}

export interface ComplianceFramework {
  id: string;
  name: string;
  version: string;
  description?: string;
  requirements: Record<string, any>;
  createdAt: Date;
}

export interface ComplianceStatus {
  id: string;
  siteId: string;
  frameworkId: string;
  status: string;
  score: number;
  lastAssessment: Date;
  gaps: string[];
}

export interface Alert {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  siteId?: string;
  relatedEventId?: string;
  isRead: boolean;
  createdAt: Date;
}

// ML Models for threat detection
export interface MlModel {
  id: string;
  name: string;
  description: string;
  version: string;
  type: 'classification' | 'anomaly_detection' | 'clustering';
  isActive: boolean;
  accuracy?: number;
  lastTrained: Date;
  features: string[];
  threatCategories: string[];
  createdAt: Date;
}

// Threat Intelligence Feeds
export interface ThreatIntelFeed {
  id: string;
  name: string;
  provider: string;
  feedUrl: string;
  feedType: 'json' | 'csv' | 'xml' | 'stix';
  updateInterval: number; // in minutes
  isActive: boolean;
  lastUpdate: Date;
  indicatorCount: number;
  createdAt: Date;
}

export interface ThreatIndicator {
  id: string;
  feedId: string;
  type: 'ip' | 'domain' | 'hash' | 'pattern';
  value: string;
  confidence: number;
  firstSeen: Date;
  lastSeen: Date;
  description?: string;
  tags: string[];
}

// WAF Rule Marketplace
export interface MarketplaceRule {
  id: string;
  name: string;
  description: string;
  ruleType: string;
  pattern: string;
  action: string;
  severity: string;
  authorId: string;
  authorName: string;
  version: string;
  downloads: number;
  rating: number;
  reviewCount: number;
  price: number; // 0 for free rules
  category: string;
  tags: string[];
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketplaceAuthor {
  id: string;
  name: string;
  email: string;
  organization?: string;
  verified: boolean;
  rating: number;
  rulesCount: number;
  createdAt: Date;
}

// Zod schemas for validation
export const insertUserSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(6),
  role: z.string().default("admin"),
});

export const insertSiteSchema = z.object({
  name: z.string().min(1).max(100),
  url: z.string().url(),
  targetUrl: z.string().url(),
  isActive: z.boolean().default(true),
  securityLevel: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  geoBlocking: z.object({
    enabled: z.boolean().default(false),
    blockedCountries: z.array(z.string()).default([]),
    allowedCountries: z.array(z.string()).default([]),
    mode: z.enum(["block", "allow"]).default("block"),
  }).default({
    enabled: false,
    blockedCountries: [],
    allowedCountries: [],
    mode: "block",
  }),
  apiSecurity: z.object({
    enabled: z.boolean().default(false),
    oauthValidation: z.boolean().default(false),
    jwtValidation: z.boolean().default(false),
    apiKeyValidation: z.boolean().default(false),
    rateLimiting: z.object({
      enabled: z.boolean().default(false),
      requestsPerMinute: z.number().default(100),
      requestsPerHour: z.number().default(1000),
    }).default({
      enabled: false,
      requestsPerMinute: 100,
      requestsPerHour: 1000,
    }),
  }).default({
    enabled: false,
    oauthValidation: false,
    jwtValidation: false,
    apiKeyValidation: false,
    rateLimiting: {
      enabled: false,
      requestsPerMinute: 100,
      requestsPerHour: 1000,
    },
  }),
  botProtection: z.object({
    enabled: z.boolean().default(false),
    captchaEnabled: z.boolean().default(false),
    captchaThreshold: z.number().min(0).max(1).default(0.5),
    behaviorAnalysis: z.boolean().default(false),
    challengeMode: z.enum(["captcha", "javascript", "both"]).default("captcha"),
  }).default({
    enabled: false,
    captchaEnabled: false,
    captchaThreshold: 0.5,
    behaviorAnalysis: false,
    challengeMode: "captcha",
  }),
});

export const insertSecurityRuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  ruleType: z.enum(["sql_injection", "xss", "csrf", "ddos", "rate_limit", "ml_threat", "geo_block", "bot_detection"]),
  pattern: z.string().min(1),
  action: z.enum(["block", "warn", "log", "captcha"]).default("block"),
  isActive: z.boolean().default(true),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  mlModelId: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  threatIntelSource: z.string().optional(),
  marketplaceRule: z.boolean().default(false),
  authorId: z.string().optional(),
});

export const insertTrafficLogSchema = z.object({
  siteId: z.string(),
  clientIp: z.string(),
  method: z.string(),
  path: z.string(),
  userAgent: z.string().optional(),
  statusCode: z.number(),
  responseTime: z.number(),
  requestSize: z.number(),
  responseSize: z.number(),
  wasBlocked: z.boolean().default(false),
  threatType: z.string().optional(),
  ruleTriggered: z.string().optional(),
  requestHeaders: z.record(z.any()).optional(),
  requestBody: z.string().optional(),
  geoLocation: z.object({
    country: z.string(),
    countryCode: z.string(),
    region: z.string(),
    city: z.string(),
    lat: z.number(),
    lng: z.number(),
    timezone: z.string(),
  }).optional(),
  botScore: z.number().min(0).max(1).optional(),
  mlThreatScore: z.number().min(0).max(1).optional(),
});

export const insertAttackEventSchema = z.object({
  siteId: z.string(),
  clientIp: z.string(),
  attackType: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  description: z.string(),
  payload: z.string().optional(),
  ruleTriggered: z.string().optional(),
  wasBlocked: z.boolean().default(true),
  geoLocation: z.object({
    country: z.string(),
    countryCode: z.string(),
    region: z.string(),
    city: z.string(),
    lat: z.number(),
    lng: z.number(),
    timezone: z.string(),
  }).optional(),
});

export const insertComplianceFrameworkSchema = z.object({
  name: z.string().min(1).max(100),
  version: z.string(),
  description: z.string().optional(),
  requirements: z.record(z.any()),
});

export const insertComplianceStatusSchema = z.object({
  siteId: z.string(),
  frameworkId: z.string(),
  status: z.enum(["compliant", "partial", "non-compliant"]),
  score: z.number().min(0).max(100),
  gaps: z.array(z.string()).default([]),
});

export const insertAlertSchema = z.object({
  type: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  title: z.string(),
  description: z.string(),
  siteId: z.string().optional(),
  relatedEventId: z.string().optional(),
  isRead: z.boolean().default(false),
});

export const insertMlModelSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string(),
  version: z.string(),
  type: z.enum(["classification", "anomaly_detection", "clustering"]),
  isActive: z.boolean().default(true),
  accuracy: z.number().min(0).max(1).optional(),
  features: z.array(z.string()),
  threatCategories: z.array(z.string()),
});

export const insertThreatIntelFeedSchema = z.object({
  name: z.string().min(1).max(100),
  provider: z.string(),
  feedUrl: z.string().url(),
  feedType: z.enum(["json", "csv", "xml", "stix"]),
  updateInterval: z.number().min(5).default(60),
  isActive: z.boolean().default(true),
});

export const insertMarketplaceRuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string(),
  ruleType: z.string(),
  pattern: z.string().min(1),
  action: z.enum(["block", "warn", "log", "captcha"]).default("block"),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  authorId: z.string(),
  authorName: z.string(),
  version: z.string().default("1.0.0"),
  price: z.number().min(0).default(0),
  category: z.string(),
  tags: z.array(z.string()).default([]),
});

// Type exports for convenience
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertSite = z.infer<typeof insertSiteSchema>;
export type InsertSecurityRule = z.infer<typeof insertSecurityRuleSchema>;
export type InsertTrafficLog = z.infer<typeof insertTrafficLogSchema>;
export type InsertAttackEvent = z.infer<typeof insertAttackEventSchema>;
export type InsertComplianceFramework = z.infer<typeof insertComplianceFrameworkSchema>;
export type InsertComplianceStatus = z.infer<typeof insertComplianceStatusSchema>;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type InsertMlModel = z.infer<typeof insertMlModelSchema>;
export type InsertThreatIntelFeed = z.infer<typeof insertThreatIntelFeedSchema>;
export type InsertMarketplaceRule = z.infer<typeof insertMarketplaceRuleSchema>;