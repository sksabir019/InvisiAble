// apps/backend/src/scanners/axe.scanner.ts

import { chromium, Page } from '@playwright/test';
import axeCore from 'axe-core';
import { existsSync } from 'fs';
import {
  BaseScanner,
  ScanInput,
  RawScanResult,
  RawAccessibilityIssue
} from './base.scanner';

export class AxeScanner extends BaseScanner {
  readonly name = 'axe';
  private readonly axeScriptPath = require.resolve('axe-core/axe.min.js');

  async scan(input: ScanInput): Promise<RawScanResult> {
    const start = Date.now();
    
    // Use Docker chromium path only if it exists, otherwise let Playwright use its default
    const dockerChromiumPath = '/usr/bin/chromium';
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || 
      (existsSync(dockerChromiumPath) ? dockerChromiumPath : undefined);

    const browser = await chromium.launch({
      headless: true,
      executablePath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });

    try {
      const page = await browser.newPage({
        viewport: input.viewport ?? { width: 1280, height: 800 }
      });

      await page.goto(input.url, { waitUntil: 'networkidle' });

      // Inject axe-core into browser context
      await this.injectAxeRuntime(page);

      const axeResults = await page.evaluate(async () => {
        const axe = (globalThis as { axe?: { run: () => Promise<any> } }).axe;
        if (!axe) {
          throw new Error('axe runtime not available in page context');
        }
        return axe.run();
      });

      const issues: RawAccessibilityIssue[] = axeResults.violations.map(
        (violation: any) => ({
          tool: 'axe',
          ruleId: violation.id,
          message: violation.description,
          severity: this.mapImpactToSeverity(violation.impact),
          wcag: violation.tags?.filter((t: string) => t.startsWith('wcag')),
          selector: violation.nodes?.[0]?.target?.[0],
          htmlSnippet: violation.nodes?.[0]?.html,
          metadata: {
            help: violation.help,
            helpUrl: violation.helpUrl
          }
        })
      );

      return {
        tool: 'axe',
        issues,
        meta: {
          durationMs: Date.now() - start,
          timestamp: this.now()
        }
      };
    } finally {
      await browser.close();
    }
  }

  private mapImpactToSeverity(
    impact: 'minor' | 'moderate' | 'serious' | 'critical'
  ): RawAccessibilityIssue['severity'] {
    return impact ?? 'moderate';
  }

  private async injectAxeRuntime(page: Page) {
    try {
      await page.addScriptTag({ path: this.axeScriptPath });
    } catch (error) {
      // Some CSPs may still reject file-based injection; fall back to inline for permissive pages
      try {
        await page.addScriptTag({ content: axeCore.source });
      } catch (fallbackError) {
        const reason = (error as Error)?.message ?? 'unknown reason';
        const fallbackReason = (fallbackError as Error)?.message ?? 'unknown fallback error';
        throw new Error(
          `Failed to inject axe-core due to CSP restrictions (${reason}). Fallback injection also failed (${fallbackReason}).`
        );
      }
    }
  }
}
