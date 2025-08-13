import { Request } from 'express';
import { SecurityRule } from '@shared/schema';

export interface SecurityDetection {
  isBlocked: boolean;
  ruleId?: string;
  ruleName?: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  threatType: string;
  matchedPattern?: string;
}

export class SecurityEngine {
  private rules: SecurityRule[] = [];

  constructor() {
    this.initializeDefaultRules();
  }

  updateRules(rules: SecurityRule[]) {
    this.rules = rules.filter(rule => rule.isActive);
    console.log(`Security engine updated with ${this.rules.length} active rules`);
  }

  analyzeRequest(req: Request, body: string): SecurityDetection {
    const fullRequest = `${req.method} ${req.path} ${JSON.stringify(req.headers)} ${body}`;
    const lowerRequest = fullRequest.toLowerCase();

    // Check each security rule
    for (const rule of this.rules) {
      if (this.matchesRule(rule, fullRequest, lowerRequest, req, body)) {
        return {
          isBlocked: rule.action === 'block',
          ruleId: rule.id,
          ruleName: rule.name,
          description: rule.description || `${rule.ruleType} detected`,
          severity: rule.severity as any,
          threatType: rule.ruleType,
          matchedPattern: rule.pattern,
        };
      }
    }

    return {
      isBlocked: false,
      description: 'No threats detected',
      severity: 'low',
      threatType: 'none',
    };
  }

  private matchesRule(rule: SecurityRule, fullRequest: string, lowerRequest: string, req: Request, body: string): boolean {
    try {
      const pattern = rule.pattern.toLowerCase();

      // Handle different rule types with specific logic
      switch (rule.ruleType) {
        case 'sql_injection':
          return this.detectSqlInjection(pattern, lowerRequest, body);

        case 'xss':
          return this.detectXss(pattern, lowerRequest, body);

        case 'csrf':
          return this.detectCsrf(pattern, req, body);

        case 'ddos':
          return this.detectDdos(pattern, req);

        case 'rate_limit':
          return this.detectRateLimit(pattern, req);

        case 'ml_threat':
          // ML threats are handled by the ML engine, basic pattern matching here
          return this.matchPattern(pattern, lowerRequest);

        case 'geo_block':
          // Geo blocking is handled by geolocation service, basic pattern matching here
          return this.matchPattern(pattern, lowerRequest);

        case 'bot_detection':
          // Bot detection is handled by bot detection service, basic pattern matching here
          return this.matchPattern(pattern, lowerRequest);

        default:
          // Generic pattern matching
          return this.matchPattern(pattern, lowerRequest);
      }
    } catch (error) {
      console.error(`Error matching rule ${rule.name}:`, error);
      return false;
    }
  }

  private detectSqlInjection(pattern: string, lowerRequest: string, body: string): boolean {
    // Check for common SQL injection patterns
    const sqlPatterns = [
      /(\bunion\b.*\bselect\b)/i,
      /((\bor\b|\band\b)\s+['"]\s*[^'"\s]*\s*['"]?\s*=\s*['"]?\s*[^'"\s]*['"]?)/i,
      /(\bselect\b.*\bfrom\b.*\bwhere\b)/i,
      /((\binsert\b|\bupdate\b|\bdelete\b|\bdrop\b|\bcreate\b|\balter\b)\s+)/i,
      /(--|\#|\/\*|\*\/)/,
      /(\bexec\b|\bexecute\b)/i,
    ];

    if (pattern.includes('union') || pattern.includes('select') || pattern.includes('sql')) {
      return sqlPatterns.some(p => p.test(lowerRequest + body));
    }

    return this.matchPattern(pattern, lowerRequest);
  }

  private detectXss(pattern: string, lowerRequest: string, body: string): boolean {
    // Check for common XSS patterns
    const xssPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /<iframe[^>]*>.*?<\/iframe>/gi,
      /javascript\s*:/gi,
      /on\w+\s*=/gi,
      /<img[^>]+src[^>]*=.*?>/gi,
      /eval\s*\(/gi,
      /expression\s*\(/gi,
    ];

    if (pattern.includes('script') || pattern.includes('javascript') || pattern.includes('xss')) {
      return xssPatterns.some(p => p.test(lowerRequest + body));
    }

    return this.matchPattern(pattern, lowerRequest);
  }

  private detectCsrf(pattern: string, req: Request, body: string): boolean {
    // Basic CSRF detection - check for missing CSRF tokens on POST/PUT/DELETE
    if (pattern.includes('csrf')) {
      const isModifyingRequest = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method);
      const hasReferer = !!req.headers.referer;
      const hasCsrfToken = !!(req.headers['x-csrf-token'] || 
                              body.includes('csrf_token') || 
                              body.includes('_token'));

      return isModifyingRequest && !hasReferer && !hasCsrfToken;
    }

    return this.matchPattern(pattern, req.method + ' ' + req.path);
  }

  private detectDdos(pattern: string, req: Request): boolean {
    // Basic DDoS detection patterns
    if (pattern.includes('ddos') || pattern.includes('flood')) {
      // This is a simplified check - real DDoS detection would track request rates
      const userAgent = req.headers['user-agent'] || '';
      const suspiciousAgents = ['wget', 'curl', 'bot', 'crawler'];
      
      return suspiciousAgents.some(agent => userAgent.toLowerCase().includes(agent));
    }

    return false;
  }

  private detectRateLimit(pattern: string, req: Request): boolean {
    // Rate limiting is handled by the API security service
    // This is just a basic pattern match
    return this.matchPattern(pattern, req.path);
  }

  private matchPattern(pattern: string, text: string): boolean {
    try {
      // Try regex matching first
      const regex = new RegExp(pattern, 'gi');
      return regex.test(text);
    } catch (error) {
      // Fall back to simple string matching if regex is invalid
      return text.includes(pattern);
    }
  }

  private initializeDefaultRules() {
    // Initialize with some basic rules - these will be overridden by database rules
    this.rules = [
      {
        id: 'default-sql-1',
        name: 'SQL Injection Detection',
        description: 'Detects common SQL injection attempts',
        ruleType: 'sql_injection',
        pattern: '(union.*select|select.*from|insert.*into)',
        action: 'block',
        isActive: true,
        severity: 'high',
        marketplaceRule: false,
        createdAt: new Date(),
      },
      {
        id: 'default-xss-1',
        name: 'XSS Detection',
        description: 'Detects cross-site scripting attempts',
        ruleType: 'xss',
        pattern: '(<script|javascript:|on\\w+\\s*=)',
        action: 'block',
        isActive: true,
        severity: 'high',
        marketplaceRule: false,
        createdAt: new Date(),
      },
    ];
  }

  getRules(): SecurityRule[] {
    return this.rules;
  }

  getRuleById(id: string): SecurityRule | undefined {
    return this.rules.find(rule => rule.id === id);
  }

  addRule(rule: SecurityRule) {
    this.rules.push(rule);
  }

  removeRule(id: string) {
    this.rules = this.rules.filter(rule => rule.id !== id);
  }

  getActiveRulesCount(): number {
    return this.rules.length;
  }

  getRulesByType(ruleType: string): SecurityRule[] {
    return this.rules.filter(rule => rule.ruleType === ruleType);
  }

  testRule(rule: SecurityRule, testRequest: string): boolean {
    return this.matchesRule(rule, testRequest, testRequest.toLowerCase(), {} as Request, '');
  }
}