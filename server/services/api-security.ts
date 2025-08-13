import { type Site } from "@shared/schema";

export interface ApiSecurityResult {
  isValid: boolean;
  errorMessage?: string;
  rateLimit?: RateLimitInfo;
}

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetTime: number;
  isExceeded: boolean;
}

export interface ApiValidationContext {
  headers: Record<string, any>;
  method: string;
  path: string;
  body?: any;
  clientIp: string;
}

export class ApiSecurityService {
  private static instance: ApiSecurityService;
  private rateLimitCache = new Map<string, RateLimitEntry>();
  private oauthTokenCache = new Map<string, OAuthTokenInfo>();
  private apiKeyCache = new Map<string, ApiKeyInfo>();

  private constructor() {
    // Clean up expired entries periodically
    setInterval(() => this.cleanupExpiredEntries(), 60 * 1000); // Every minute
  }

  static getInstance(): ApiSecurityService {
    if (!ApiSecurityService.instance) {
      ApiSecurityService.instance = new ApiSecurityService();
    }
    return ApiSecurityService.instance;
  }

  async validateApiSecurity(
    context: ApiValidationContext,
    site: Site
  ): Promise<ApiSecurityResult> {
    if (!site.apiSecurity.enabled) {
      return { isValid: true };
    }

    // Rate limiting check
    if (site.apiSecurity.rateLimiting.enabled) {
      const rateLimitResult = await this.checkRateLimit(context, site);
      if (rateLimitResult.rateLimit?.isExceeded) {
        return {
          isValid: false,
          errorMessage: 'Rate limit exceeded',
          rateLimit: rateLimitResult.rateLimit,
        };
      }
    }

    // OAuth validation
    if (site.apiSecurity.oauthValidation) {
      const oauthResult = await this.validateOAuth(context);
      if (!oauthResult.isValid) {
        return oauthResult;
      }
    }

    // JWT validation
    if (site.apiSecurity.jwtValidation) {
      const jwtResult = await this.validateJWT(context);
      if (!jwtResult.isValid) {
        return jwtResult;
      }
    }

    // API Key validation
    if (site.apiSecurity.apiKeyValidation) {
      const apiKeyResult = await this.validateApiKey(context);
      if (!apiKeyResult.isValid) {
        return apiKeyResult;
      }
    }

    return { isValid: true };
  }

  private async checkRateLimit(
    context: ApiValidationContext,
    site: Site
  ): Promise<ApiSecurityResult> {
    const key = `${site.id}:${context.clientIp}`;
    const now = Date.now();
    const { rateLimiting } = site.apiSecurity;

    let entry = this.rateLimitCache.get(key);
    if (!entry) {
      entry = {
        minuteCount: 0,
        hourCount: 0,
        minuteResetTime: now + 60 * 1000,
        hourResetTime: now + 60 * 60 * 1000,
      };
      this.rateLimitCache.set(key, entry);
    }

    // Reset counters if time windows have expired
    if (now >= entry.minuteResetTime) {
      entry.minuteCount = 0;
      entry.minuteResetTime = now + 60 * 1000;
    }

    if (now >= entry.hourResetTime) {
      entry.hourCount = 0;
      entry.hourResetTime = now + 60 * 60 * 1000;
    }

    // Check limits
    const minuteExceeded = entry.minuteCount >= rateLimiting.requestsPerMinute;
    const hourExceeded = entry.hourCount >= rateLimiting.requestsPerHour;

    if (minuteExceeded || hourExceeded) {
      return {
        isValid: false,
        errorMessage: minuteExceeded 
          ? 'Rate limit exceeded: too many requests per minute'
          : 'Rate limit exceeded: too many requests per hour',
        rateLimit: {
          limit: minuteExceeded ? rateLimiting.requestsPerMinute : rateLimiting.requestsPerHour,
          remaining: 0,
          resetTime: minuteExceeded ? entry.minuteResetTime : entry.hourResetTime,
          isExceeded: true,
        },
      };
    }

    // Increment counters
    entry.minuteCount++;
    entry.hourCount++;

    return {
      isValid: true,
      rateLimit: {
        limit: rateLimiting.requestsPerMinute,
        remaining: rateLimiting.requestsPerMinute - entry.minuteCount,
        resetTime: entry.minuteResetTime,
        isExceeded: false,
      },
    };
  }

  private async validateOAuth(context: ApiValidationContext): Promise<ApiSecurityResult> {
    const authHeader = context.headers.authorization;
    
    if (!authHeader) {
      return {
        isValid: false,
        errorMessage: 'Missing Authorization header',
      };
    }

    if (!authHeader.startsWith('Bearer ')) {
      return {
        isValid: false,
        errorMessage: 'Invalid Authorization header format',
      };
    }

    const token = authHeader.substring(7);
    
    // Check token cache
    const cachedToken = this.oauthTokenCache.get(token);
    if (cachedToken) {
      if (cachedToken.expiresAt <= Date.now()) {
        this.oauthTokenCache.delete(token);
        return {
          isValid: false,
          errorMessage: 'Access token has expired',
        };
      }

      return { isValid: true };
    }

    // In a real implementation, this would validate with OAuth provider
    const tokenValidation = await this.simulateOAuthValidation(token);
    
    if (tokenValidation.isValid) {
      // Cache the token
      this.oauthTokenCache.set(token, {
        userId: tokenValidation.userId!,
        scope: tokenValidation.scope!,
        expiresAt: Date.now() + (tokenValidation.expiresIn! * 1000),
      });
    }

    return {
      isValid: tokenValidation.isValid,
      errorMessage: tokenValidation.errorMessage,
    };
  }

  private async validateJWT(context: ApiValidationContext): Promise<ApiSecurityResult> {
    const authHeader = context.headers.authorization;
    
    if (!authHeader) {
      return {
        isValid: false,
        errorMessage: 'Missing Authorization header',
      };
    }

    let token: string;
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (authHeader.startsWith('JWT ')) {
      token = authHeader.substring(4);
    } else {
      return {
        isValid: false,
        errorMessage: 'Invalid Authorization header format',
      };
    }

    // In a real implementation, this would use a proper JWT library
    const jwtValidation = await this.simulateJWTValidation(token);

    return {
      isValid: jwtValidation.isValid,
      errorMessage: jwtValidation.errorMessage,
    };
  }

  private async validateApiKey(context: ApiValidationContext): Promise<ApiSecurityResult> {
    const apiKey = context.headers['x-api-key'] || 
                   context.headers['api-key'] ||
                   context.headers['apikey'];

    if (!apiKey) {
      return {
        isValid: false,
        errorMessage: 'Missing API key',
      };
    }

    // Check API key cache
    const cachedKey = this.apiKeyCache.get(apiKey);
    if (cachedKey) {
      if (cachedKey.isDisabled) {
        return {
          isValid: false,
          errorMessage: 'API key has been disabled',
        };
      }

      if (cachedKey.expiresAt && cachedKey.expiresAt <= Date.now()) {
        return {
          isValid: false,
          errorMessage: 'API key has expired',
        };
      }

      return { isValid: true };
    }

    // In a real implementation, this would validate against a database
    const keyValidation = await this.simulateApiKeyValidation(apiKey);
    
    if (keyValidation.isValid) {
      // Cache the API key info
      this.apiKeyCache.set(apiKey, {
        userId: keyValidation.userId!,
        permissions: keyValidation.permissions!,
        isDisabled: false,
        expiresAt: keyValidation.expiresAt,
      });
    }

    return {
      isValid: keyValidation.isValid,
      errorMessage: keyValidation.errorMessage,
    };
  }

  private async simulateOAuthValidation(token: string): Promise<{
    isValid: boolean;
    errorMessage?: string;
    userId?: string;
    scope?: string;
    expiresIn?: number;
  }> {
    // Simulate OAuth token validation
    // In production, this would call the OAuth provider's introspection endpoint

    if (token.length < 10) {
      return {
        isValid: false,
        errorMessage: 'Invalid token format',
      };
    }

    // Simulate some invalid tokens
    const invalidTokens = ['invalid_token', 'expired_token', 'malformed_token'];
    if (invalidTokens.includes(token)) {
      return {
        isValid: false,
        errorMessage: 'Invalid or expired token',
      };
    }

    // Simulate successful validation
    return {
      isValid: true,
      userId: `user_${token.substring(0, 8)}`,
      scope: 'read write',
      expiresIn: 3600, // 1 hour
    };
  }

  private async simulateJWTValidation(token: string): Promise<{
    isValid: boolean;
    errorMessage?: string;
  }> {
    // Simulate JWT validation
    // In production, this would use a proper JWT library like jsonwebtoken

    const parts = token.split('.');
    if (parts.length !== 3) {
      return {
        isValid: false,
        errorMessage: 'Invalid JWT format',
      };
    }

    try {
      // Simulate decoding the payload (without verification for demo)
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      
      // Check expiration
      if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
        return {
          isValid: false,
          errorMessage: 'JWT has expired',
        };
      }

      // Simulate signature validation
      if (token.includes('invalid_signature')) {
        return {
          isValid: false,
          errorMessage: 'Invalid JWT signature',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        errorMessage: 'Invalid JWT payload',
      };
    }
  }

  private async simulateApiKeyValidation(apiKey: string): Promise<{
    isValid: boolean;
    errorMessage?: string;
    userId?: string;
    permissions?: string[];
    expiresAt?: number;
  }> {
    // Simulate API key validation
    // In production, this would query a database

    if (apiKey.length < 16) {
      return {
        isValid: false,
        errorMessage: 'Invalid API key format',
      };
    }

    // Simulate some valid API keys
    const validKeyPatterns = [
      /^sk_test_[a-zA-Z0-9]{24}$/,
      /^api_[a-zA-Z0-9]{32}$/,
      /^[a-zA-Z0-9]{40}$/,
    ];

    const isValidFormat = validKeyPatterns.some(pattern => pattern.test(apiKey));
    if (!isValidFormat) {
      return {
        isValid: false,
        errorMessage: 'Invalid API key format',
      };
    }

    // Simulate disabled keys
    if (apiKey.includes('disabled')) {
      return {
        isValid: false,
        errorMessage: 'API key has been revoked',
      };
    }

    return {
      isValid: true,
      userId: `api_user_${apiKey.substring(0, 8)}`,
      permissions: ['read', 'write'],
      expiresAt: apiKey.includes('expires') ? Date.now() + 30 * 24 * 60 * 60 * 1000 : undefined,
    };
  }

  private cleanupExpiredEntries() {
    const now = Date.now();

    // Clean rate limit cache
    for (const [key, entry] of this.rateLimitCache.entries()) {
      if (now >= entry.hourResetTime) {
        this.rateLimitCache.delete(key);
      }
    }

    // Clean OAuth token cache
    for (const [token, info] of this.oauthTokenCache.entries()) {
      if (info.expiresAt <= now) {
        this.oauthTokenCache.delete(token);
      }
    }

    // API key cache doesn't need cleanup as keys don't expire frequently
  }

  getRateLimitStatus(clientIp: string, siteId: string): RateLimitInfo | null {
    const key = `${siteId}:${clientIp}`;
    const entry = this.rateLimitCache.get(key);
    
    if (!entry) return null;

    const now = Date.now();
    const minuteRemaining = Math.max(0, entry.minuteResetTime - now);
    
    return {
      limit: 0, // Would need site config here
      remaining: 0, // Would calculate from entry
      resetTime: entry.minuteResetTime,
      isExceeded: false, // Would calculate based on limits
    };
  }
}

interface RateLimitEntry {
  minuteCount: number;
  hourCount: number;
  minuteResetTime: number;
  hourResetTime: number;
}

interface OAuthTokenInfo {
  userId: string;
  scope: string;
  expiresAt: number;
}

interface ApiKeyInfo {
  userId: string;
  permissions: string[];
  isDisabled: boolean;
  expiresAt?: number;
}

export const apiSecurityService = ApiSecurityService.getInstance();