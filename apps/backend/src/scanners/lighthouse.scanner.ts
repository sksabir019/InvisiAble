import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import {
  BaseScanner,
  ScanInput,
  RawScanResult,
  RawAccessibilityIssue
} from './base.scanner';

export class LighthouseScanner extends BaseScanner {
  readonly name = 'lighthouse';

  async scan(input: ScanInput): Promise<RawScanResult> {
    const chrome = await launch({ chromeFlags: ['--headless'] });

    const result = await lighthouse(input.url, {
      port: chrome.port,
      onlyCategories: ['accessibility']
    });

    await chrome.kill();

    const audits = result?.lhr?.audits ?? {};
    const issues: RawAccessibilityIssue[] = [];

    Object.values<any>(audits).forEach(audit => {
      if (audit.score !== 1 && audit.details?.items?.length) {
        issues.push({
          tool: 'lighthouse',
          ruleId: audit.id,
          message: audit.title,
          severity: 'moderate',
          wcag: audit.tags ?? [],
          metadata: {
            description: audit.description
          }
        });
      }
    });

    return {
      tool: 'lighthouse',
      issues
    };
  }
}
