import { storage } from "../storage";
import { type ThreatIntelMatch, type ThreatIndicator } from "@shared/schema";

export interface ThreatIntelResult {
  isMatch: boolean;
  matches: ThreatIntelMatch[];
  highestConfidence: number;
}

export class ThreatIntelligenceEngine {
  private static instance: ThreatIntelligenceEngine;
  private indicatorCache = new Map<string, ThreatIndicator[]>();
  private lastCacheUpdate = new Date(0);
  private cacheExpiryMinutes = 15;

  private constructor() {
    // Initialize with sample threat indicators
    this.initializeSampleIndicators();
    // Update feeds periodically
    setInterval(() => this.updateFeeds(), 5 * 60 * 1000); // Every 5 minutes
  }

  static getInstance(): ThreatIntelligenceEngine {
    if (!ThreatIntelligenceEngine.instance) {
      ThreatIntelligenceEngine.instance = new ThreatIntelligenceEngine();
    }
    return ThreatIntelligenceEngine.instance;
  }

  async checkThreatIntelligence(
    clientIp: string,
    domain?: string,
    userAgent?: string,
    payload?: string
  ): Promise<ThreatIntelResult> {
    await this.ensureCacheUpdated();

    const matches: ThreatIntelMatch[] = [];

    // Check IP address
    if (clientIp) {
      const ipMatches = await this.checkIpThreatIntel(clientIp);
      matches.push(...ipMatches);
    }

    // Check domain
    if (domain) {
      const domainMatches = await this.checkDomainThreatIntel(domain);
      matches.push(...domainMatches);
    }

    // Check for suspicious patterns in payload
    if (payload) {
      const patternMatches = await this.checkPatternThreatIntel(payload);
      matches.push(...patternMatches);
    }

    const highestConfidence = matches.length > 0 
      ? Math.max(...matches.map(m => m.confidence))
      : 0;

    return {
      isMatch: matches.length > 0,
      matches,
      highestConfidence
    };
  }

  private async ensureCacheUpdated() {
    const now = new Date();
    const cacheAge = now.getTime() - this.lastCacheUpdate.getTime();
    const maxAge = this.cacheExpiryMinutes * 60 * 1000;

    if (cacheAge > maxAge) {
      await this.updateIndicatorCache();
    }
  }

  private async updateIndicatorCache() {
    try {
      const indicators = await storage.getThreatIndicators();
      
      // Group indicators by type
      const ipIndicators = indicators.filter(i => i.type === 'ip');
      const domainIndicators = indicators.filter(i => i.type === 'domain');
      const patternIndicators = indicators.filter(i => i.type === 'pattern');

      this.indicatorCache.set('ip', ipIndicators);
      this.indicatorCache.set('domain', domainIndicators);
      this.indicatorCache.set('pattern', patternIndicators);

      this.lastCacheUpdate = new Date();
    } catch (error) {
      console.error('Failed to update threat intelligence cache:', error);
    }
  }

  private async checkIpThreatIntel(clientIp: string): Promise<ThreatIntelMatch[]> {
    const ipIndicators = this.indicatorCache.get('ip') || [];
    const matches: ThreatIntelMatch[] = [];

    for (const indicator of ipIndicators) {
      if (this.matchesIpPattern(clientIp, indicator.value)) {
        const feed = await storage.getThreatIntelFeed(indicator.feedId);
        if (feed) {
          matches.push({
            feedId: indicator.feedId,
            feedName: feed.name,
            indicatorType: 'ip',
            indicator: indicator.value,
            confidence: indicator.confidence,
            lastSeen: indicator.lastSeen,
            description: indicator.description,
          });
        }
      }
    }

    return matches;
  }

  private async checkDomainThreatIntel(domain: string): Promise<ThreatIntelMatch[]> {
    const domainIndicators = this.indicatorCache.get('domain') || [];
    const matches: ThreatIntelMatch[] = [];

    for (const indicator of domainIndicators) {
      if (this.matchesDomainPattern(domain, indicator.value)) {
        const feed = await storage.getThreatIntelFeed(indicator.feedId);
        if (feed) {
          matches.push({
            feedId: indicator.feedId,
            feedName: feed.name,
            indicatorType: 'domain',
            indicator: indicator.value,
            confidence: indicator.confidence,
            lastSeen: indicator.lastSeen,
            description: indicator.description,
          });
        }
      }
    }

    return matches;
  }

  private async checkPatternThreatIntel(payload: string): Promise<ThreatIntelMatch[]> {
    const patternIndicators = this.indicatorCache.get('pattern') || [];
    const matches: ThreatIntelMatch[] = [];

    for (const indicator of patternIndicators) {
      if (this.matchesPattern(payload, indicator.value)) {
        const feed = await storage.getThreatIntelFeed(indicator.feedId);
        if (feed) {
          matches.push({
            feedId: indicator.feedId,
            feedName: feed.name,
            indicatorType: 'pattern',
            indicator: indicator.value,
            confidence: indicator.confidence,
            lastSeen: indicator.lastSeen,
            description: indicator.description,
          });
        }
      }
    }

    return matches;
  }

  private matchesIpPattern(clientIp: string, pattern: string): boolean {
    // Support exact matches and CIDR notation
    if (pattern === clientIp) {
      return true;
    }

    // Simple CIDR matching (for demonstration)
    if (pattern.includes('/')) {
      const [network, prefixLength] = pattern.split('/');
      const prefix = parseInt(prefixLength, 10);
      
      if (prefix >= 24) {
        // For /24 and higher, match the first 3 octets
        const clientParts = clientIp.split('.');
        const networkParts = network.split('.');
        return clientParts[0] === networkParts[0] && 
               clientParts[1] === networkParts[1] && 
               clientParts[2] === networkParts[2];
      }
    }

    return false;
  }

  private matchesDomainPattern(domain: string, pattern: string): boolean {
    // Exact match
    if (pattern === domain) {
      return true;
    }

    // Wildcard subdomain matching
    if (pattern.startsWith('*.')) {
      const baseDomain = pattern.substring(2);
      return domain.endsWith('.' + baseDomain) || domain === baseDomain;
    }

    return false;
  }

  private matchesPattern(text: string, pattern: string): boolean {
    try {
      const regex = new RegExp(pattern, 'i');
      return regex.test(text);
    } catch (error) {
      // If regex is invalid, fall back to simple string matching
      return text.toLowerCase().includes(pattern.toLowerCase());
    }
  }

  private async updateFeeds() {
    try {
      const activeFeeds = await storage.getActiveThreatIntelFeeds();
      
      for (const feed of activeFeeds) {
        const timeSinceLastUpdate = Date.now() - feed.lastUpdate.getTime();
        const updateIntervalMs = feed.updateInterval * 60 * 1000;
        
        if (timeSinceLastUpdate >= updateIntervalMs) {
          await this.updateFeed(feed.id);
        }
      }
    } catch (error) {
      console.error('Failed to update threat intelligence feeds:', error);
    }
  }

  private async updateFeed(feedId: string) {
    try {
      const feed = await storage.getThreatIntelFeed(feedId);
      if (!feed || !feed.isActive) {
        return;
      }

      console.log(`Updating threat intelligence feed: ${feed.name}`);
      
      // In a real implementation, this would fetch data from the feed URL
      // For demonstration, we'll simulate adding new indicators
      await this.simulateFeedUpdate(feedId);

      // Update the feed's last update time
      await storage.updateThreatIntelFeed(feedId, {
        lastUpdate: new Date(),
      });

    } catch (error) {
      console.error(`Failed to update feed ${feedId}:`, error);
    }
  }

  private async simulateFeedUpdate(feedId: string) {
    // Simulate adding new threat indicators
    const sampleIndicators = this.generateSampleIndicators(feedId);
    
    for (const indicator of sampleIndicators) {
      await storage.addThreatIndicator(indicator);
    }
  }

  private generateSampleIndicators(feedId: string): Omit<ThreatIndicator, 'id'>[] {
    const now = new Date();
    
    return [
      {
        feedId,
        type: 'ip',
        value: this.generateRandomIp(),
        confidence: 0.8 + Math.random() * 0.2,
        firstSeen: new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000),
        lastSeen: now,
        description: 'Malicious IP detected in botnet activity',
        tags: ['botnet', 'malware', 'c2'],
      },
      {
        feedId,
        type: 'domain',
        value: this.generateRandomDomain(),
        confidence: 0.7 + Math.random() * 0.3,
        firstSeen: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        lastSeen: now,
        description: 'Malicious domain hosting phishing content',
        tags: ['phishing', 'malware', 'fraud'],
      },
    ];
  }

  private generateRandomIp(): string {
    return `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
  }

  private generateRandomDomain(): string {
    const domains = [
      'malicious-site.com',
      'phishing-bank.org',
      'fake-security.net',
      'scam-portal.co',
      'malware-host.info'
    ];
    return domains[Math.floor(Math.random() * domains.length)];
  }

  private async initializeSampleIndicators() {
    try {
      const feeds = await storage.getActiveThreatIntelFeeds();
      
      for (const feed of feeds) {
        // Add sample indicators for each feed
        const sampleIndicators: Omit<ThreatIndicator, 'id'>[] = [
          {
            feedId: feed.id,
            type: 'ip',
            value: '192.168.1.100',
            confidence: 0.9,
            firstSeen: new Date(Date.now() - 24 * 60 * 60 * 1000),
            lastSeen: new Date(),
            description: 'Known botnet C&C server',
            tags: ['botnet', 'c2', 'malware'],
          },
          {
            feedId: feed.id,
            type: 'ip',
            value: '10.0.0.50',
            confidence: 0.85,
            firstSeen: new Date(Date.now() - 48 * 60 * 60 * 1000),
            lastSeen: new Date(Date.now() - 2 * 60 * 60 * 1000),
            description: 'Source of DDoS attacks',
            tags: ['ddos', 'attack', 'botnet'],
          },
          {
            feedId: feed.id,
            type: 'domain',
            value: '*.malicious-example.com',
            confidence: 0.95,
            firstSeen: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            lastSeen: new Date(),
            description: 'Phishing domain impersonating banks',
            tags: ['phishing', 'financial', 'fraud'],
          },
          {
            feedId: feed.id,
            type: 'pattern',
            value: 'eval\\s*\\(\\s*base64_decode',
            confidence: 0.8,
            firstSeen: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
            lastSeen: new Date(Date.now() - 60 * 60 * 1000),
            description: 'PHP malware payload pattern',
            tags: ['malware', 'php', 'webshell'],
          },
        ];

        for (const indicator of sampleIndicators) {
          await storage.addThreatIndicator(indicator);
        }
      }
    } catch (error) {
      console.error('Failed to initialize sample indicators:', error);
    }
  }
}

export const threatIntelligenceEngine = ThreatIntelligenceEngine.getInstance();