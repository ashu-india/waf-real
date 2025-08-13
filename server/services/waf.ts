import { createProxyMiddleware, type Options } from 'http-proxy-middleware';
import { Request, Response, NextFunction } from 'express';
import { SecurityEngine, SecurityDetection } from './security-engine';
import { mlThreatDetector } from './ml-engine';
import { threatIntelligenceEngine } from './threat-intel';
import { geolocationService } from './geolocation';
import { botDetectionService } from './bot-detection';
import { apiSecurityService } from './api-security';
import { storage } from '../storage';
import { InsertTrafficLog, InsertAttackEvent, InsertAlert } from '@shared/schema';

export interface WAFOptions {
  target: string;
  siteId: string;
  securityLevel: string;
}

export interface AdvancedSecurityResult {
  shouldBlock: boolean;
  blockReason: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  threatSources: string[];
  mlScore?: number;
  botScore?: number;
  geoThreatScore?: number;
  challengeRequired?: boolean;
  challengeType?: 'captcha' | 'javascript';
}

export class WAFService {
  private securityEngine: SecurityEngine;
  private blockedIPs: Set<string> = new Set();

  constructor() {
    this.securityEngine = new SecurityEngine();
    this.initializeSecurityRules();
  }

  private async initializeSecurityRules() {
    try {
      const rules = await storage.getActiveSecurityRules();
      this.securityEngine.updateRules(rules);
      console.log(`Loaded ${rules.length} security rules`);
    } catch (error) {
      console.error('Failed to load security rules:', error);
    }
  }

  async refreshSecurityRules() {
    await this.initializeSecurityRules();
  }

  createProxy(options: WAFOptions) {
    const proxyOptions: Options = {
      target: options.target,
      changeOrigin: true,
      secure: false,
      onProxyReq: async (proxyReq: any, req: Request, res: Response) => {
        const startTime = Date.now();
        (req as any).startTime = startTime;
        (req as any).siteId = options.siteId;

        try {
          // Get site configuration
          const site = await storage.getSite(options.siteId);
          if (!site) {
            res.status(404).json({ error: 'Site not found' });
            return;
          }

          // Get request details
          const clientIp = this.getClientIP(req);
          const userAgent = req.headers['user-agent'] || '';
          let body = '';
          if (req.body) {
            body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
          }

          // Advanced security analysis
          const securityResult = await this.performAdvancedSecurityAnalysis(
            req,
            clientIp,
            userAgent,
            body,
            site
          );

          if (securityResult.shouldBlock) {
            // Handle challenges (CAPTCHA, JavaScript)
            if (securityResult.challengeRequired) {
              return this.handleChallenge(req, res, securityResult);
            }

            // Log attack event with advanced details
            await this.logAdvancedAttackEvent(req, securityResult, options.siteId);

            // Create alert for significant threats
            if (securityResult.severity === 'high' || securityResult.severity === 'critical') {
              await this.createAdvancedSecurityAlert(req, securityResult, options.siteId);
            }

            // Block the request
            res.status(403).json({
              error: 'Request blocked by WAF',
              reason: securityResult.blockReason,
              sources: securityResult.threatSources,
              severity: securityResult.severity,
              timestamp: new Date().toISOString(),
            });
            return;
          }

          // Add security headers
          this.addSecurityHeaders(proxyReq, req);

        } catch (error) {
          console.error('WAF security analysis error:', error);
          // Don't block on analysis errors, just log them
        }
      },
      onProxyRes: async (proxyRes: any, req: Request, res: Response) => {
        const endTime = Date.now();
        const startTime = (req as any).startTime || endTime;
        const responseTime = endTime - startTime;

        try {
          // Log enhanced traffic data
          await this.logAdvancedTraffic(req, proxyRes, responseTime, (req as any).siteId);
          
          // Add security headers to response
          this.addResponseSecurityHeaders(proxyRes);
        } catch (error) {
          console.error('WAF response processing error:', error);
        }
      },
      onError: (err: any, req: Request, res: Response) => {
        console.error('Proxy error:', err);
        res.status(502).json({
          error: 'Bad Gateway',
          message: 'The WAF proxy encountered an error',
          timestamp: new Date().toISOString(),
        });
      },
    };

    return createProxyMiddleware(proxyOptions);
  }

  private async performAdvancedSecurityAnalysis(
    req: Request,
    clientIp: string,
    userAgent: string,
    body: string,
    site: any
  ): Promise<AdvancedSecurityResult> {
    const threatSources: string[] = [];
    let shouldBlock = false;
    let blockReason = '';
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
    let mlScore = 0;
    let botScore = 0;
    let geoThreatScore = 0;
    let challengeRequired = false;
    let challengeType: 'captcha' | 'javascript' | undefined;

    // 1. Traditional security engine analysis
    const basicDetection = this.securityEngine.analyzeRequest(req, body);
    if (basicDetection.isBlocked) {
      shouldBlock = true;
      blockReason = basicDetection.description;
      severity = basicDetection.severity as any;
      threatSources.push('pattern_matching');
    }

    // 2. ML-based threat detection
    try {
      const mlAnalysis = await mlThreatDetector.analyzeRequest(
        req.method,
        req.path,
        req.headers as Record<string, any>,
        body,
        clientIp
      );

      if (mlAnalysis) {
        mlScore = mlAnalysis.confidence;
        if (mlAnalysis.shouldBlock) {
          shouldBlock = true;
          if (!blockReason) blockReason = `ML detected ${mlAnalysis.threatCategory} threat`;
          threatSources.push('ml_detection');
          if (mlAnalysis.confidence > 0.8) severity = 'high';
          else if (mlAnalysis.confidence > 0.6) severity = 'medium';
        }
      }
    } catch (error) {
      console.error('ML threat detection error:', error);
    }

    // 3. Threat intelligence check
    try {
      const domain = req.headers.host;
      const threatIntelResult = await threatIntelligenceEngine.checkThreatIntelligence(
        clientIp,
        domain,
        userAgent,
        body
      );

      if (threatIntelResult.isMatch) {
        shouldBlock = true;
        blockReason = blockReason || `IP/Domain matches threat intelligence feeds`;
        threatSources.push('threat_intelligence');
        if (threatIntelResult.highestConfidence > 0.8) severity = 'critical';
        else if (threatIntelResult.highestConfidence > 0.6) severity = 'high';
      }
    } catch (error) {
      console.error('Threat intelligence check error:', error);
    }

    // 4. Geolocation blocking and risk assessment
    try {
      const geoResult = await geolocationService.checkGeoblocking(clientIp, site);
      if (geoResult.isBlocked) {
        shouldBlock = true;
        blockReason = blockReason || geoResult.reason || 'Geographic restriction';
        threatSources.push('geolocation_block');
        severity = 'medium';
      } else {
        geoThreatScore = await geolocationService.getThreatScore(geoResult.location);
        if (geoThreatScore > 0.7) {
          threatSources.push('high_risk_geo');
          if (severity === 'low') severity = 'medium';
        }
      }
    } catch (error) {
      console.error('Geolocation check error:', error);
    }

    // 5. Bot detection and CAPTCHA challenges
    try {
      const botResult = await botDetectionService.analyzeRequest(
        clientIp,
        userAgent,
        req.headers as Record<string, any>,
        site,
        req.path
      );

      botScore = botResult.analysis.score;
      if (botResult.shouldChallenge) {
        challengeRequired = true;
        challengeType = botResult.challengeType;
        
        if (botResult.challengeType !== 'none') {
          // Don't block immediately for challenges, present challenge first
          if (!shouldBlock) {
            threatSources.push('bot_detection');
            if (botScore > 0.8) severity = 'medium';
          }
        }
      }
    } catch (error) {
      console.error('Bot detection error:', error);
    }

    // 6. API security validation
    try {
      const apiResult = await apiSecurityService.validateApiSecurity(
        {
          headers: req.headers as Record<string, any>,
          method: req.method,
          path: req.path,
          body: body,
          clientIp,
        },
        site
      );

      if (!apiResult.isValid) {
        shouldBlock = true;
        blockReason = blockReason || apiResult.errorMessage || 'API security validation failed';
        threatSources.push('api_security');
        if (apiResult.errorMessage?.includes('rate limit')) {
          severity = 'medium';
        }
      }
    } catch (error) {
      console.error('API security validation error:', error);
    }

    return {
      shouldBlock,
      blockReason,
      severity,
      threatSources,
      mlScore,
      botScore,
      geoThreatScore,
      challengeRequired,
      challengeType,
    };
  }

  private handleChallenge(req: Request, res: Response, securityResult: AdvancedSecurityResult) {
    if (securityResult.challengeType === 'captcha') {
      res.status(403).json({
        challenge: 'captcha',
        message: 'Please complete the CAPTCHA to continue',
        reason: 'Bot detection triggered',
        severity: securityResult.severity,
        timestamp: new Date().toISOString(),
      });
    } else if (securityResult.challengeType === 'javascript') {
      res.status(200).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Security Check</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
            .challenge { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 30px; text-align: center; }
            .spinner { border: 4px solid #f3f3f3; border-radius: 50%; border-top: 4px solid #3498db; width: 40px; height: 40px; animation: spin 2s linear infinite; margin: 20px auto; }
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          </style>
        </head>
        <body>
          <div class="challenge">
            <h2>Security Verification</h2>
            <p>Verifying your browser...</p>
            <div class="spinner"></div>
            <p id="status">Please wait while we verify your request.</p>
          </div>
          <script>
            setTimeout(function() {
              document.getElementById('status').innerText = 'Verification complete. Redirecting...';
              setTimeout(function() {
                window.location.reload();
              }, 1000);
            }, 3000);
          </script>
        </body>
        </html>
      `);
    }
  }

  private getClientIP(req: Request): string {
    return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
           (req.headers['x-real-ip'] as string) ||
           req.ip ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           '127.0.0.1';
  }

  private addSecurityHeaders(proxyReq: any, req: Request) {
    // Add security headers to proxied request
    proxyReq.setHeader('X-Forwarded-By', 'SecureGuard-WAF');
    proxyReq.setHeader('X-Real-IP', this.getClientIP(req));
    proxyReq.setHeader('X-WAF-Version', '2.0');
  }

  private addResponseSecurityHeaders(proxyRes: any) {
    // Enhanced security headers for response
    proxyRes.headers['X-Content-Type-Options'] = 'nosniff';
    proxyRes.headers['X-Frame-Options'] = 'DENY';
    proxyRes.headers['X-XSS-Protection'] = '1; mode=block';
    proxyRes.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
    proxyRes.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin';
    proxyRes.headers['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()';
    proxyRes.headers['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'";
    proxyRes.headers['X-Powered-By'] = 'SecureGuard-WAF-Advanced';
  }

  private async logAdvancedTraffic(req: Request, proxyRes: any, responseTime: number, siteId: string) {
    try {
      const clientIp = this.getClientIP(req);
      const requestSize = parseInt(req.headers['content-length'] || '0');
      const responseSize = parseInt(proxyRes.headers['content-length'] || '0');
      const userAgent = req.headers['user-agent'] || '';

      // Get geolocation data
      let geoLocation;
      let botScore;
      let mlThreatScore;

      try {
        geoLocation = await geolocationService.getGeoLocation(clientIp);
      } catch (error) {
        console.error('Error getting geolocation:', error);
      }

      try {
        const site = await storage.getSite(siteId);
        if (site) {
          const botResult = await botDetectionService.analyzeRequest(
            clientIp,
            userAgent,
            req.headers as Record<string, any>,
            site,
            req.path
          );
          botScore = botResult.analysis.score;

          const mlResult = await mlThreatDetector.analyzeRequest(
            req.method,
            req.path,
            req.headers as Record<string, any>,
            req.body ? JSON.stringify(req.body) : '',
            clientIp
          );
          mlThreatScore = mlResult?.confidence;
        }
      } catch (error) {
        console.error('Error getting threat scores:', error);
      }

      const trafficLog: InsertTrafficLog = {
        siteId,
        clientIp,
        method: req.method,
        path: req.path,
        userAgent,
        statusCode: proxyRes.statusCode || 200,
        responseTime,
        requestSize,
        responseSize,
        wasBlocked: false,
        requestHeaders: req.headers as Record<string, any>,
        requestBody: req.body ? JSON.stringify(req.body) : undefined,
        geoLocation,
        botScore,
        mlThreatScore,
      };

      await storage.logTraffic(trafficLog);
    } catch (error) {
      console.error('Failed to log traffic:', error);
    }
  }

  private async logAdvancedAttackEvent(req: Request, securityResult: AdvancedSecurityResult, siteId: string) {
    try {
      const clientIp = this.getClientIP(req);
      
      // Get geolocation data
      let geoLocation;
      try {
        geoLocation = await geolocationService.getGeoLocation(clientIp);
      } catch (error) {
        console.error('Error getting geolocation for attack event:', error);
      }

      const attackEvent: InsertAttackEvent = {
        siteId,
        clientIp,
        attackType: securityResult.threatSources.join(', '),
        severity: securityResult.severity,
        description: securityResult.blockReason,
        payload: req.body ? JSON.stringify(req.body) : undefined,
        wasBlocked: true,
        geoLocation,
      };

      await storage.logAttackEvent(attackEvent);
    } catch (error) {
      console.error('Failed to log attack event:', error);
    }
  }

  private async createAdvancedSecurityAlert(req: Request, securityResult: AdvancedSecurityResult, siteId: string) {
    try {
      const clientIp = this.getClientIP(req);
      
      const alert: InsertAlert = {
        type: 'security_threat',
        severity: securityResult.severity,
        title: `${securityResult.severity.toUpperCase()} Security Threat Detected`,
        description: `${securityResult.blockReason} from IP ${clientIp}. Sources: ${securityResult.threatSources.join(', ')}`,
        siteId,
      };

      await storage.createAlert(alert);
    } catch (error) {
      console.error('Failed to create security alert:', error);
    }
  }

  // Public methods for managing the WAF
  async blockIP(ip: string) {
    this.blockedIPs.add(ip);
  }

  async unblockIP(ip: string) {
    this.blockedIPs.delete(ip);
  }

  getBlockedIPs(): string[] {
    return Array.from(this.blockedIPs);
  }

  async getSecurityMetrics(siteId?: string, hours = 24) {
    try {
      const [trafficMetrics, attackMetrics, alerts] = await Promise.all([
        storage.getTrafficMetrics(siteId, hours),
        storage.getAttackMetrics(hours),
        storage.getAlerts(50)
      ]);

      return {
        traffic: trafficMetrics,
        attacks: attackMetrics,
        recentAlerts: alerts.slice(0, 10),
        threatSources: this.calculateThreatSources(attackMetrics),
      };
    } catch (error) {
      console.error('Error getting security metrics:', error);
      return {
        traffic: { totalRequests: 0, blockedRequests: 0, avgResponseTime: 0, uniqueIps: 0 },
        attacks: { totalAttacks: 0, blockedAttacks: 0, attackTypes: {}, severityDistribution: {} },
        recentAlerts: [],
        threatSources: {},
      };
    }
  }

  private calculateThreatSources(attackMetrics: any) {
    // Calculate distribution of threat sources from attack types
    const sources = {
      'Pattern Matching': 0,
      'ML Detection': 0,
      'Threat Intelligence': 0,
      'Geolocation Block': 0,
      'Bot Detection': 0,
      'API Security': 0,
    };

    if (attackMetrics.attackTypes) {
      Object.entries(attackMetrics.attackTypes).forEach(([type, count]: [string, any]) => {
        if (type.includes('pattern') || type.includes('sql') || type.includes('xss')) {
          sources['Pattern Matching'] += count;
        } else if (type.includes('ml') || type.includes('machine learning')) {
          sources['ML Detection'] += count;
        } else if (type.includes('intel') || type.includes('threat')) {
          sources['Threat Intelligence'] += count;
        } else if (type.includes('geo') || type.includes('location')) {
          sources['Geolocation Block'] += count;
        } else if (type.includes('bot') || type.includes('automation')) {
          sources['Bot Detection'] += count;
        } else if (type.includes('api') || type.includes('rate')) {
          sources['API Security'] += count;
        }
      });
    }

    return sources;
  }
}

export const wafService = new WAFService();