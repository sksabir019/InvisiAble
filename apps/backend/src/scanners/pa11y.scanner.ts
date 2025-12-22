// apps/backend/src/scanners/pa11y.scanner.ts

import pa11y from 'pa11y';
import { existsSync } from 'fs';
import {
  BaseScanner,
  ScanInput,
  RawScanResult,
  RawAccessibilityIssue
} from './base.scanner';

export class Pa11yScanner extends BaseScanner {
  readonly name = 'pa11y';

  async scan(input: ScanInput): Promise<RawScanResult> {
    const start = Date.now();

    // Use Docker chromium path only if it exists, otherwise let Puppeteer use its default
    const dockerChromiumPath = '/usr/bin/chromium';
    const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || 
      (existsSync(dockerChromiumPath) ? dockerChromiumPath : undefined);

    const chromeLaunchConfig: any = {
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    };

    // Only set executablePath if we have a valid one
    if (executablePath) {
      chromeLaunchConfig.executablePath = executablePath;
    }

    const results = await pa11y(input.url, {
      standard: 'WCAG2AA',
      includeWarnings: true,
      timeout: 30000,
      chromeLaunchConfig
    });

    const issues: RawAccessibilityIssue[] = results.issues.map((issue: any) => ({
      tool: 'pa11y',
      ruleId: issue.code,
      message: issue.message,
      severity: this.mapTypeToSeverity(issue.type),
      wcag: issue.code?.match(/WCAG\d+/g) ?? [],
      selector: issue.selector,
      metadata: {
        context: issue.context
      }
    }));

    return {
      tool: 'pa11y',
      issues,
      meta: {
        durationMs: Date.now() - start,
        timestamp: this.now()
      }
    };
  }

  private mapTypeToSeverity(
    type: 'error' | 'warning' | 'notice'
  ): RawAccessibilityIssue['severity'] {
    switch (type) {
      case 'error':
        return 'critical';
      case 'warning':
        return 'moderate';
      default:
        return 'minor';
    }
  }
}
