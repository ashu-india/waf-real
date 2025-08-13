import { storage } from "../storage";
import { type MlPrediction, type ThreatIntelMatch } from "@shared/schema";

export interface MlThreatAnalysis {
  prediction: MlPrediction;
  shouldBlock: boolean;
  confidence: number;
  threatCategory: string;
}

export class MlThreatDetector {
  private static instance: MlThreatDetector;

  private constructor() {}

  static getInstance(): MlThreatDetector {
    if (!MlThreatDetector.instance) {
      MlThreatDetector.instance = new MlThreatDetector();
    }
    return MlThreatDetector.instance;
  }

  async analyzeRequest(
    method: string,
    path: string,
    headers: Record<string, any>,
    body: string = '',
    clientIp: string
  ): Promise<MlThreatAnalysis | null> {
    const activeMlModels = await storage.getActiveMlModels();
    
    if (activeMlModels.length === 0) {
      return null;
    }

    // Extract features from request
    const features = this.extractFeatures(method, path, headers, body);
    
    let highestThreatScore = 0;
    let bestPrediction: MlPrediction | null = null;

    // Run through all active ML models
    for (const model of activeMlModels) {
      const prediction = await this.runModelPrediction(model.id, features);
      if (prediction && prediction.confidence > highestThreatScore) {
        highestThreatScore = prediction.confidence;
        bestPrediction = prediction;
      }
    }

    if (!bestPrediction) {
      return null;
    }

    return {
      prediction: bestPrediction,
      shouldBlock: bestPrediction.prediction === 'malicious' && bestPrediction.confidence > 0.7,
      confidence: bestPrediction.confidence,
      threatCategory: bestPrediction.threatCategory || 'unknown'
    };
  }

  private extractFeatures(
    method: string,
    path: string,
    headers: Record<string, any>,
    body: string
  ): Record<string, number> {
    const userAgent = headers['user-agent'] || '';
    const contentType = headers['content-type'] || '';
    
    return {
      // Request characteristics
      request_length: (path + body).length,
      path_length: path.length,
      body_length: body.length,
      
      // Special characters and encoding patterns
      special_chars: (path + body).match(/[<>'"&;(){}[\]\\|`~!@#$%^*+=]/g)?.length || 0,
      url_encoded_chars: (path + body).match(/%[0-9a-fA-F]{2}/g)?.length || 0,
      double_encoding: (path + body).match(/%25[0-9a-fA-F]{2}/g)?.length || 0,
      
      // SQL injection patterns
      sql_keywords: this.countSqlKeywords(path + body),
      sql_union_patterns: (path + body.toLowerCase()).match(/union\s+(all\s+)?select/g)?.length || 0,
      sql_comment_patterns: (path + body).match(/(--|\/\*|\*\/|#)/g)?.length || 0,
      
      // XSS patterns
      script_tags: (path + body.toLowerCase()).match(/<script[^>]*>/g)?.length || 0,
      event_handlers: (path + body.toLowerCase()).match(/on\w+\s*=/g)?.length || 0,
      javascript_patterns: (path + body.toLowerCase()).match(/javascript\s*:/g)?.length || 0,
      html_entities: (path + body).match(/&#?\w+;/g)?.length || 0,
      
      // HTTP method features
      is_post: method.toUpperCase() === 'POST' ? 1 : 0,
      is_put: method.toUpperCase() === 'PUT' ? 1 : 0,
      is_delete: method.toUpperCase() === 'DELETE' ? 1 : 0,
      
      // Header analysis
      header_count: Object.keys(headers).length,
      has_referer: headers['referer'] ? 1 : 0,
      has_user_agent: userAgent ? 1 : 0,
      suspicious_user_agent: this.isSuspiciousUserAgent(userAgent) ? 1 : 0,
      
      // Content type analysis
      is_json: contentType.includes('application/json') ? 1 : 0,
      is_xml: contentType.includes('application/xml') || contentType.includes('text/xml') ? 1 : 0,
      is_form_data: contentType.includes('application/x-www-form-urlencoded') ? 1 : 0,
      
      // Path analysis
      path_depth: path.split('/').length - 1,
      has_query_params: path.includes('?') ? 1 : 0,
      query_param_count: (path.split('?')[1] || '').split('&').filter(p => p.length > 0).length,
      
      // Suspicious patterns
      directory_traversal: (path + body).match(/\.\.[\/\\]/g)?.length || 0,
      null_bytes: (path + body).match(/\x00/g)?.length || 0,
      control_chars: (path + body).match(/[\x00-\x1f\x7f]/g)?.length || 0,
    };
  }

  private countSqlKeywords(text: string): number {
    const sqlKeywords = [
      'select', 'insert', 'update', 'delete', 'drop', 'create', 'alter', 'exec', 'execute',
      'union', 'from', 'where', 'into', 'values', 'table', 'database', 'column', 'schema',
      'grant', 'revoke', 'commit', 'rollback', 'truncate', 'having', 'group', 'order'
    ];
    
    let count = 0;
    const lowerText = text.toLowerCase();
    
    for (const keyword of sqlKeywords) {
      const matches = lowerText.match(new RegExp(`\\b${keyword}\\b`, 'g'));
      if (matches) {
        count += matches.length;
      }
    }
    
    return count;
  }

  private isSuspiciousUserAgent(userAgent: string): boolean {
    const suspiciousPatterns = [
      /sqlmap/i,
      /nikto/i,
      /nmap/i,
      /burp/i,
      /w3af/i,
      /acunetix/i,
      /netsparker/i,
      /zap/i,
      /curl/i,
      /wget/i,
      /python-requests/i,
      /bot/i,
      /crawler/i,
      /spider/i
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(userAgent));
  }

  private async runModelPrediction(
    modelId: string,
    features: Record<string, number>
  ): Promise<MlPrediction | null> {
    const model = await storage.getMlModel(modelId);
    if (!model || !model.isActive) {
      return null;
    }

    // Simulate ML model prediction
    // In a real implementation, this would call actual ML models (TensorFlow.js, ONNX.js, etc.)
    let confidence = 0;
    let prediction: 'benign' | 'malicious' = 'benign';
    let threatCategory = '';

    if (model.name.includes('SQL Injection')) {
      confidence = this.simulateSqlInjectionModel(features);
      threatCategory = 'sql_injection';
    } else if (model.name.includes('XSS')) {
      confidence = this.simulateXssModel(features);
      threatCategory = 'xss';
    } else if (model.name.includes('Anomaly')) {
      confidence = this.simulateAnomalyModel(features);
      threatCategory = 'anomaly';
    }

    prediction = confidence > 0.5 ? 'malicious' : 'benign';

    return {
      modelId,
      confidence,
      features,
      prediction,
      threatCategory,
    };
  }

  private simulateSqlInjectionModel(features: Record<string, number>): number {
    let score = 0;

    // SQL keyword presence (high weight)
    score += features.sql_keywords * 0.15;
    score += features.sql_union_patterns * 0.25;
    score += features.sql_comment_patterns * 0.15;

    // Special characters (medium weight)
    score += Math.min(features.special_chars / 20, 1) * 0.1;
    score += features.url_encoded_chars * 0.05;

    // Request characteristics (low weight)
    score += features.is_post * 0.05;
    score += Math.min(features.request_length / 1000, 1) * 0.1;

    // Suspicious patterns (high weight)
    score += features.directory_traversal * 0.1;

    return Math.min(score, 1);
  }

  private simulateXssModel(features: Record<string, number>): number {
    let score = 0;

    // XSS patterns (high weight)
    score += features.script_tags * 0.3;
    score += features.event_handlers * 0.2;
    score += features.javascript_patterns * 0.2;
    score += features.html_entities * 0.1;

    // Special characters (medium weight)
    score += Math.min(features.special_chars / 15, 1) * 0.1;

    // Request characteristics (low weight)
    score += features.is_post * 0.05;
    score += Math.min(features.body_length / 500, 1) * 0.05;

    return Math.min(score, 1);
  }

  private simulateAnomalyModel(features: Record<string, number>): number {
    let score = 0;

    // Anomaly indicators
    score += features.suspicious_user_agent * 0.2;
    score += Math.min(features.request_length / 2000, 1) * 0.15;
    score += features.null_bytes * 0.15;
    score += features.control_chars * 0.1;
    score += Math.min(features.special_chars / 30, 1) * 0.1;

    // Request method anomalies
    if (features.is_delete || features.is_put) {
      score += 0.1;
    }

    // Path anomalies
    score += Math.min(features.path_depth / 10, 1) * 0.1;
    score += features.directory_traversal * 0.1;

    return Math.min(score, 1);
  }
}

export const mlThreatDetector = MlThreatDetector.getInstance();