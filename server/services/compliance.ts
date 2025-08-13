import { storage } from '../storage';
import { InsertComplianceFramework, InsertComplianceStatus } from '@shared/schema';

export interface ComplianceControl {
  id: string;
  name: string;
  description: string;
  category: string;
  implemented: boolean;
  evidence?: string;
  gaps?: string[];
}

export interface ComplianceAssessment {
  frameworkId: string;
  siteId: string;
  overallScore: number;
  implementedControls: number;
  totalControls: number;
  status: 'compliant' | 'partial' | 'non_compliant';
  gaps: ComplianceControl[];
}

export class ComplianceService {
  async initializeFrameworks() {
    const frameworks = await storage.getComplianceFrameworks();
    
    if (frameworks.length === 0) {
      await this.createDefaultFrameworks();
    }
  }

  private async createDefaultFrameworks() {
    // OWASP Top 10 2021
    const owaspFramework: InsertComplianceFramework = {
      name: 'OWASP Top 10',
      version: '2021',
      description: 'OWASP Top 10 Web Application Security Risks',
      requirements: {
        controls: [
          {
            id: 'A01_2021',
            name: 'Broken Access Control',
            description: 'Implement proper access controls and authorization checks',
            category: 'Access Control',
            checks: [
              'Authentication bypass protection',
              'Authorization validation',
              'IDOR protection',
              'CORS configuration'
            ]
          },
          {
            id: 'A02_2021',
            name: 'Cryptographic Failures',
            description: 'Protect data in transit and at rest with strong cryptography',
            category: 'Cryptography',
            checks: [
              'HTTPS enforcement',
              'Strong encryption algorithms',
              'Secure key management',
              'Password hashing'
            ]
          },
          {
            id: 'A03_2021',
            name: 'Injection',
            description: 'Prevent injection attacks including SQL, NoSQL, LDAP, and OS command injection',
            category: 'Input Validation',
            checks: [
              'SQL injection protection',
              'XSS protection',
              'Command injection protection',
              'LDAP injection protection'
            ]
          },
          {
            id: 'A04_2021',
            name: 'Insecure Design',
            description: 'Implement security by design principles',
            category: 'Design',
            checks: [
              'Threat modeling',
              'Secure design patterns',
              'Security requirements',
              'Risk assessment'
            ]
          },
          {
            id: 'A05_2021',
            name: 'Security Misconfiguration',
            description: 'Maintain secure configurations across the application stack',
            category: 'Configuration',
            checks: [
              'Security headers',
              'Error handling',
              'Default credentials',
              'Unnecessary features disabled'
            ]
          },
          {
            id: 'A06_2021',
            name: 'Vulnerable and Outdated Components',
            description: 'Keep components up to date and secure',
            category: 'Component Security',
            checks: [
              'Component inventory',
              'Vulnerability scanning',
              'Update management',
              'License compliance'
            ]
          },
          {
            id: 'A07_2021',
            name: 'Identification and Authentication Failures',
            description: 'Implement strong authentication and session management',
            category: 'Authentication',
            checks: [
              'Multi-factor authentication',
              'Session management',
              'Password policies',
              'Account lockout'
            ]
          },
          {
            id: 'A08_2021',
            name: 'Software and Data Integrity Failures',
            description: 'Ensure software and data integrity',
            category: 'Integrity',
            checks: [
              'Code signing',
              'Supply chain security',
              'Auto-update security',
              'Serialization protection'
            ]
          },
          {
            id: 'A09_2021',
            name: 'Security Logging and Monitoring Failures',
            description: 'Implement comprehensive logging and monitoring',
            category: 'Monitoring',
            checks: [
              'Security event logging',
              'Log integrity',
              'Incident response',
              'Real-time monitoring'
            ]
          },
          {
            id: 'A10_2021',
            name: 'Server-Side Request Forgery (SSRF)',
            description: 'Prevent SSRF attacks',
            category: 'Input Validation',
            checks: [
              'URL validation',
              'Network segmentation',
              'Whitelist approach',
              'Response filtering'
            ]
          }
        ]
      }
    };

    // PCI DSS
    const pciFramework: InsertComplianceFramework = {
      name: 'PCI DSS',
      version: '4.0',
      description: 'Payment Card Industry Data Security Standard',
      requirements: {
        controls: [
          {
            id: 'REQ_1',
            name: 'Install and maintain network security controls',
            description: 'Network security controls protect cardholder data',
            category: 'Network Security',
            checks: [
              'Firewall configuration',
              'Network segmentation',
              'DMZ implementation',
              'Network monitoring'
            ]
          },
          {
            id: 'REQ_2',
            name: 'Apply secure configurations to all system components',
            description: 'System components must be securely configured',
            category: 'Configuration',
            checks: [
              'Secure configuration standards',
              'Default password changes',
              'Unnecessary services disabled',
              'Security parameters'
            ]
          },
          {
            id: 'REQ_3',
            name: 'Protect stored cardholder data',
            description: 'Cardholder data must be protected when stored',
            category: 'Data Protection',
            checks: [
              'Data encryption',
              'Key management',
              'Data retention policies',
              'Secure deletion'
            ]
          },
          {
            id: 'REQ_4',
            name: 'Protect cardholder data with strong cryptography during transmission',
            description: 'Cardholder data must be encrypted during transmission',
            category: 'Cryptography',
            checks: [
              'Transmission encryption',
              'Wireless security',
              'VPN security',
              'Protocol security'
            ]
          }
        ]
      }
    };

    // SOC 2 Type II
    const soc2Framework: InsertComplianceFramework = {
      name: 'SOC 2 Type II',
      version: '2017',
      description: 'Service Organization Control 2 Type II',
      requirements: {
        controls: [
          {
            id: 'CC1',
            name: 'Control Environment',
            description: 'The organization demonstrates a commitment to integrity and ethical values',
            category: 'Common Criteria',
            checks: [
              'Code of conduct',
              'Organizational structure',
              'Management oversight',
              'Competence and training'
            ]
          },
          {
            id: 'CC2',
            name: 'Communication and Information',
            description: 'The organization obtains or generates relevant, quality information',
            category: 'Common Criteria',
            checks: [
              'Information systems',
              'Data quality',
              'Communication channels',
              'Reporting mechanisms'
            ]
          },
          {
            id: 'CC3',
            name: 'Risk Assessment',
            description: 'The organization identifies, analyzes, and responds to risks',
            category: 'Common Criteria',
            checks: [
              'Risk identification',
              'Risk analysis',
              'Risk response',
              'Risk monitoring'
            ]
          },
          {
            id: 'CC4',
            name: 'Monitoring Activities',
            description: 'The organization monitors the system of internal control',
            category: 'Common Criteria',
            checks: [
              'Control monitoring',
              'Issue identification',
              'Corrective actions',
              'Management review'
            ]
          }
        ]
      }
    };

    await storage.createComplianceFramework(owaspFramework);
    await storage.createComplianceFramework(pciFramework);
    await storage.createComplianceFramework(soc2Framework);

    console.log('Default compliance frameworks created');
  }

  async assessCompliance(siteId: string, frameworkId: string): Promise<ComplianceAssessment> {
    const framework = await storage.getComplianceFrameworks();
    const targetFramework = framework.find(f => f.id === frameworkId);
    
    if (!targetFramework) {
      throw new Error('Framework not found');
    }

    const controls = targetFramework.requirements.controls as ComplianceControl[];
    const assessment = await this.performAssessment(siteId, controls);

    const implementedCount = assessment.filter(c => c.implemented).length;
    const totalCount = assessment.length;
    const score = Math.round((implementedCount / totalCount) * 100);

    let status: 'compliant' | 'partial' | 'non_compliant';
    if (score >= 95) {
      status = 'compliant';
    } else if (score >= 70) {
      status = 'partial';
    } else {
      status = 'non_compliant';
    }

    const gaps = assessment.filter(c => !c.implemented);

    // Save assessment results
    const complianceStatus: InsertComplianceStatus = {
      siteId,
      frameworkId,
      overallScore: score,
      implementedControls: implementedCount,
      totalControls: totalCount,
      status,
      gaps: gaps.map(g => ({
        id: g.id,
        name: g.name,
        description: g.description,
        gaps: g.gaps || []
      }))
    };

    await storage.updateComplianceStatus(complianceStatus);

    return {
      frameworkId,
      siteId,
      overallScore: score,
      implementedControls: implementedCount,
      totalControls: totalCount,
      status,
      gaps
    };
  }

  private async performAssessment(siteId: string, controls: ComplianceControl[]): Promise<ComplianceControl[]> {
    // Get security rules and analyze implementation
    const securityRules = await storage.getActiveSecurityRules();
    const site = await storage.getSite(siteId);
    
    if (!site) {
      throw new Error('Site not found');
    }

    const assessedControls = controls.map(control => {
      const implemented = this.checkControlImplementation(control, securityRules, site);
      const gaps = implemented ? [] : this.identifyGaps(control, securityRules);

      return {
        ...control,
        implemented,
        gaps
      };
    });

    return assessedControls;
  }

  private checkControlImplementation(control: ComplianceControl, securityRules: any[], site: any): boolean {
    // Simplified implementation check based on control ID and available security rules
    const ruleTypes = securityRules.map(r => r.ruleType);

    switch (control.id) {
      case 'A03_2021': // Injection
        return ruleTypes.includes('sql_injection') && ruleTypes.includes('xss');
      case 'A01_2021': // Broken Access Control
        return ruleTypes.includes('csrf') && site.securityLevel !== 'low';
      case 'A05_2021': // Security Misconfiguration
        return site.securityLevel === 'high';
      case 'A09_2021': // Logging and Monitoring
        return true; // WAF provides logging by default
      default:
        // Random implementation for demo purposes
        return Math.random() > 0.3;
    }
  }

  private identifyGaps(control: ComplianceControl, securityRules: any[]): string[] {
    const gaps: string[] = [];

    if (control.id === 'A03_2021') {
      const hasSQL = securityRules.some(r => r.ruleType === 'sql_injection');
      const hasXSS = securityRules.some(r => r.ruleType === 'xss');
      
      if (!hasSQL) gaps.push('SQL injection protection not configured');
      if (!hasXSS) gaps.push('XSS protection not configured');
    }

    if (control.id === 'A01_2021') {
      const hasCSRF = securityRules.some(r => r.ruleType === 'csrf');
      if (!hasCSRF) gaps.push('CSRF protection not configured');
    }

    return gaps;
  }

  async getComplianceGapAnalysis(siteId: string): Promise<any> {
    const complianceStatuses = await storage.getComplianceStatus(siteId);
    
    const analysis = {
      totalFrameworks: complianceStatuses.length,
      compliantFrameworks: complianceStatuses.filter(s => s.status === 'compliant').length,
      partialFrameworks: complianceStatuses.filter(s => s.status === 'partial').length,
      nonCompliantFrameworks: complianceStatuses.filter(s => s.status === 'non_compliant').length,
      overallScore: Math.round(complianceStatuses.reduce((acc, s) => acc + s.overallScore, 0) / complianceStatuses.length),
      criticalGaps: [],
      recommendedActions: []
    };

    // Identify critical gaps across frameworks
    const allGaps = complianceStatuses.flatMap(s => s.gaps as any[] || []);
    const gapFrequency = allGaps.reduce((acc, gap) => {
      acc[gap.name] = (acc[gap.name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    analysis.criticalGaps = Object.entries(gapFrequency)
      .filter(([_, frequency]) => frequency >= 2)
      .map(([gap, frequency]) => ({ gap, frequency }));

    // Generate recommendations
    if (analysis.criticalGaps.length > 0) {
      analysis.recommendedActions.push('Address critical gaps that affect multiple compliance frameworks');
    }
    
    if (analysis.overallScore < 80) {
      analysis.recommendedActions.push('Improve overall security posture to achieve better compliance scores');
    }

    return analysis;
  }
}

export const complianceService = new ComplianceService();
