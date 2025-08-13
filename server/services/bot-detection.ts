import { type BotAnalysis, type Site } from "@shared/schema";

export interface BotDetectionResult {
  analysis: BotAnalysis;
  shouldChallenge: boolean;
  challengeType: 'captcha' | 'javascript' | 'none';
}

export class BotDetectionService {
  private static instance: BotDetectionService;
  private behaviorTracker = new Map<string, BehaviorProfile>();
  private deviceFingerprints = new Map<string, DeviceFingerprint>();

  private constructor() {
    // Clean up old tracking data periodically
    setInterval(() => this.cleanupOldData(), 60 * 60 * 1000); // Every hour
  }

  static getInstance(): BotDetectionService {
    if (!BotDetectionService.instance) {
      BotDetectionService.instance = new BotDetectionService();
    }
    return BotDetectionService.instance;
  }

  async analyzeRequest(
    clientIp: string,
    userAgent: string,
    headers: Record<string, any>,
    site: Site,
    requestPath?: string,
    timing?: RequestTiming
  ): Promise<BotDetectionResult> {
    if (!site.botProtection.enabled) {
      return {
        analysis: {
          score: 0,
          factors: [],
          challengeRequired: false,
        },
        shouldChallenge: false,
        challengeType: 'none',
      };
    }

    const analysis = await this.performBotAnalysis(
      clientIp,
      userAgent,
      headers,
      site,
      requestPath,
      timing
    );

    const shouldChallenge = analysis.score > site.botProtection.captchaThreshold;
    let challengeType: 'captcha' | 'javascript' | 'none' = 'none';

    if (shouldChallenge && site.botProtection.captchaEnabled) {
      challengeType = site.botProtection.challengeMode === 'both' 
        ? (analysis.score > 0.8 ? 'captcha' : 'javascript')
        : site.botProtection.challengeMode;
    }

    return {
      analysis,
      shouldChallenge,
      challengeType,
    };
  }

  private async performBotAnalysis(
    clientIp: string,
    userAgent: string,
    headers: Record<string, any>,
    site: Site,
    requestPath?: string,
    timing?: RequestTiming
  ): Promise<BotAnalysis> {
    let botScore = 0;
    const factors: string[] = [];

    // User-Agent analysis
    const userAgentScore = this.analyzeUserAgent(userAgent);
    botScore += userAgentScore * 0.3;
    if (userAgentScore > 0.5) {
      factors.push('suspicious_user_agent');
    }

    // Headers analysis
    const headersScore = this.analyzeHeaders(headers);
    botScore += headersScore * 0.25;
    if (headersScore > 0.5) {
      factors.push('suspicious_headers');
    }

    // Behavior analysis (if enabled)
    if (site.botProtection.behaviorAnalysis) {
      const behaviorScore = await this.analyzeBehavior(clientIp, requestPath, timing);
      botScore += behaviorScore * 0.25;
      if (behaviorScore > 0.5) {
        factors.push('suspicious_behavior');
      }
    }

    // Device fingerprinting
    const fingerprintScore = await this.analyzeDeviceFingerprint(clientIp, userAgent, headers);
    botScore += fingerprintScore * 0.2;
    if (fingerprintScore > 0.5) {
      factors.push('suspicious_fingerprint');
    }

    // Clamp score between 0 and 1
    botScore = Math.min(Math.max(botScore, 0), 1);

    const challengeRequired = botScore > site.botProtection.captchaThreshold;
    const challengeType = challengeRequired 
      ? (site.botProtection.challengeMode === 'both' 
          ? (botScore > 0.8 ? 'captcha' : 'javascript') 
          : site.botProtection.challengeMode)
      : undefined;

    return {
      score: botScore,
      factors,
      behaviorPattern: await this.getBehaviorPattern(clientIp),
      deviceFingerprint: await this.getDeviceFingerprint(clientIp),
      challengeRequired,
      challengeType,
    };
  }

  private analyzeUserAgent(userAgent: string): number {
    let score = 0;

    if (!userAgent || userAgent.trim() === '') {
      score += 0.8; // Missing User-Agent is highly suspicious
    } else {
      const lowerUA = userAgent.toLowerCase();

      // Known bot patterns
      const botPatterns = [
        /bot/i, /crawler/i, /spider/i, /scraper/i, /curl/i, /wget/i,
        /python/i, /php/i, /java/i, /perl/i, /ruby/i,
        /httpclient/i, /okhttp/i, /apache-httpclient/i,
        /selenium/i, /phantomjs/i, /headlesschrome/i
      ];

      for (const pattern of botPatterns) {
        if (pattern.test(lowerUA)) {
          score += 0.7;
          break;
        }
      }

      // Security tools
      const securityToolPatterns = [
        /sqlmap/i, /nikto/i, /nmap/i, /burp/i, /w3af/i,
        /acunetix/i, /netsparker/i, /zap/i, /owasp/i
      ];

      for (const pattern of securityToolPatterns) {
        if (pattern.test(lowerUA)) {
          score += 0.9;
          break;
        }
      }

      // Unusual or outdated browsers
      if (lowerUA.includes('msie 6') || lowerUA.includes('msie 7')) {
        score += 0.3;
      }

      // Very short or very long user agents
      if (userAgent.length < 20 || userAgent.length > 500) {
        score += 0.2;
      }

      // Missing common browser details
      if (!lowerUA.includes('mozilla') && !lowerUA.includes('webkit')) {
        score += 0.3;
      }
    }

    return Math.min(score, 1);
  }

  private analyzeHeaders(headers: Record<string, any>): number {
    let score = 0;

    // Check for common headers
    const commonHeaders = ['accept', 'accept-language', 'accept-encoding', 'referer'];
    const missingHeaders = commonHeaders.filter(header => !headers[header]);
    score += missingHeaders.length * 0.1;

    // Check Accept header
    const accept = headers['accept'];
    if (!accept) {
      score += 0.2;
    } else if (accept === '*/*') {
      score += 0.15; // Generic accept header is suspicious
    }

    // Check Accept-Language
    if (!headers['accept-language']) {
      score += 0.15;
    }

    // Check Accept-Encoding
    if (!headers['accept-encoding']) {
      score += 0.1;
    } else if (!headers['accept-encoding'].includes('gzip')) {
      score += 0.1; // Most browsers support gzip
    }

    // Check for automation-specific headers
    const automationHeaders = [
      'x-requested-with',
      'x-forwarded-for',
      'x-real-ip',
      'x-automation-tool',
      'selenium-remote-control'
    ];

    for (const header of automationHeaders) {
      if (headers[header]) {
        score += 0.2;
      }
    }

    // Check header order and casing (simplified)
    const headerKeys = Object.keys(headers);
    if (headerKeys.length < 5) {
      score += 0.1; // Too few headers
    }

    // Check for non-standard header values
    const connection = headers['connection'];
    if (connection && connection.toLowerCase() !== 'keep-alive' && connection.toLowerCase() !== 'close') {
      score += 0.1;
    }

    return Math.min(score, 1);
  }

  private async analyzeBehavior(
    clientIp: string,
    requestPath?: string,
    timing?: RequestTiming
  ): Promise<number> {
    let score = 0;

    const behaviorProfile = this.getBehaviorProfile(clientIp);

    // Request frequency analysis
    if (behaviorProfile.requestCount > 100) {
      score += 0.3; // High request volume
    }

    const avgInterval = behaviorProfile.getAverageInterval();
    if (avgInterval < 100) {
      score += 0.4; // Very fast requests (likely automated)
    } else if (avgInterval < 1000 && behaviorProfile.requestCount > 20) {
      score += 0.2; // Consistently fast requests
    }

    // Pattern analysis
    if (behaviorProfile.hasRegularPattern()) {
      score += 0.3; // Too regular to be human
    }

    // Path traversal patterns
    if (requestPath && this.isPathTraversalPattern(requestPath)) {
      score += 0.4;
    }

    // Mouse/keyboard interaction (would be provided by client-side JS)
    if (behaviorProfile.interactionEvents === 0 && behaviorProfile.requestCount > 5) {
      score += 0.3; // No human interaction events
    }

    return Math.min(score, 1);
  }

  private async analyzeDeviceFingerprint(
    clientIp: string,
    userAgent: string,
    headers: Record<string, any>
  ): Promise<number> {
    let score = 0;

    const fingerprint = this.getOrCreateDeviceFingerprint(clientIp, userAgent, headers);

    // Check for fingerprint consistency
    if (fingerprint.inconsistentHeaders > 3) {
      score += 0.3;
    }

    // Check for multiple user agents from same IP
    if (fingerprint.userAgents.size > 5) {
      score += 0.4; // Multiple different user agents from same IP
    }

    // Check for suspicious patterns in screen resolution, timezone, etc.
    // (These would typically come from client-side JavaScript)
    if (fingerprint.hasInconsistentTimezone) {
      score += 0.2;
    }

    return Math.min(score, 1);
  }

  private getBehaviorProfile(clientIp: string): BehaviorProfile {
    if (!this.behaviorTracker.has(clientIp)) {
      this.behaviorTracker.set(clientIp, new BehaviorProfile(clientIp));
    }
    
    const profile = this.behaviorTracker.get(clientIp)!;
    profile.recordRequest();
    return profile;
  }

  private async getBehaviorPattern(clientIp: string): Promise<string | undefined> {
    const profile = this.behaviorTracker.get(clientIp);
    if (!profile) return undefined;

    if (profile.hasRegularPattern()) {
      return 'regular_intervals';
    }

    if (profile.getAverageInterval() < 100) {
      return 'rapid_fire';
    }

    if (profile.requestCount > 100) {
      return 'high_volume';
    }

    return 'normal';
  }

  private getOrCreateDeviceFingerprint(
    clientIp: string,
    userAgent: string,
    headers: Record<string, any>
  ): DeviceFingerprint {
    if (!this.deviceFingerprints.has(clientIp)) {
      this.deviceFingerprints.set(clientIp, new DeviceFingerprint(clientIp));
    }

    const fingerprint = this.deviceFingerprints.get(clientIp)!;
    fingerprint.updateFromRequest(userAgent, headers);
    return fingerprint;
  }

  private async getDeviceFingerprint(clientIp: string): Promise<string | undefined> {
    const fingerprint = this.deviceFingerprints.get(clientIp);
    return fingerprint?.generateFingerprint();
  }

  private isPathTraversalPattern(path: string): boolean {
    const suspiciousPatterns = [
      /\.\.[\/\\]/,
      /\/admin[\/]?$/i,
      /\/wp-admin[\/]?/i,
      /\/phpmyadmin[\/]?/i,
      /\.php$/,
      /\.asp$/,
      /\.jsp$/,
      /\/(config|settings|admin|login)$/i,
    ];

    return suspiciousPatterns.some(pattern => pattern.test(path));
  }

  private cleanupOldData() {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago

    // Clean behavior profiles
    for (const [ip, profile] of this.behaviorTracker.entries()) {
      if (profile.lastSeen < cutoff) {
        this.behaviorTracker.delete(ip);
      }
    }

    // Clean device fingerprints
    for (const [ip, fingerprint] of this.deviceFingerprints.entries()) {
      if (fingerprint.lastSeen < cutoff) {
        this.deviceFingerprints.delete(ip);
      }
    }
  }
}

class BehaviorProfile {
  clientIp: string;
  requestCount = 0;
  requestTimes: number[] = [];
  lastSeen = Date.now();
  interactionEvents = 0;

  constructor(clientIp: string) {
    this.clientIp = clientIp;
  }

  recordRequest() {
    this.requestCount++;
    this.requestTimes.push(Date.now());
    this.lastSeen = Date.now();

    // Keep only last 100 requests to prevent memory bloat
    if (this.requestTimes.length > 100) {
      this.requestTimes = this.requestTimes.slice(-100);
    }
  }

  getAverageInterval(): number {
    if (this.requestTimes.length < 2) return Infinity;

    let totalInterval = 0;
    for (let i = 1; i < this.requestTimes.length; i++) {
      totalInterval += this.requestTimes[i] - this.requestTimes[i - 1];
    }

    return totalInterval / (this.requestTimes.length - 1);
  }

  hasRegularPattern(): boolean {
    if (this.requestTimes.length < 5) return false;

    const intervals = [];
    for (let i = 1; i < this.requestTimes.length; i++) {
      intervals.push(this.requestTimes[i] - this.requestTimes[i - 1]);
    }

    // Check if intervals are suspiciously regular
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, interval) => {
      return sum + Math.pow(interval - avgInterval, 2);
    }, 0) / intervals.length;

    const standardDeviation = Math.sqrt(variance);
    const coefficientOfVariation = standardDeviation / avgInterval;

    // If coefficient of variation is very low, the pattern is very regular
    return coefficientOfVariation < 0.1 && intervals.length >= 5;
  }
}

class DeviceFingerprint {
  clientIp: string;
  userAgents = new Set<string>();
  acceptLanguages = new Set<string>();
  acceptEncodings = new Set<string>();
  inconsistentHeaders = 0;
  hasInconsistentTimezone = false;
  lastSeen = Date.now();

  constructor(clientIp: string) {
    this.clientIp = clientIp;
  }

  updateFromRequest(userAgent: string, headers: Record<string, any>) {
    const previousUACount = this.userAgents.size;
    this.userAgents.add(userAgent);
    
    if (this.userAgents.size > previousUACount && previousUACount > 0) {
      this.inconsistentHeaders++;
    }

    if (headers['accept-language']) {
      this.acceptLanguages.add(headers['accept-language']);
    }

    if (headers['accept-encoding']) {
      this.acceptEncodings.add(headers['accept-encoding']);
    }

    this.lastSeen = Date.now();
  }

  generateFingerprint(): string {
    const components = [
      Array.from(this.userAgents).sort().join('|'),
      Array.from(this.acceptLanguages).sort().join('|'),
      Array.from(this.acceptEncodings).sort().join('|'),
    ];

    return Buffer.from(components.join(':::')).toString('base64');
  }
}

interface RequestTiming {
  requestStart: number;
  responseEnd: number;
  domContentLoaded?: number;
  mouseEvents?: number;
  keyboardEvents?: number;
}

export const botDetectionService = BotDetectionService.getInstance();