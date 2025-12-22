import { NormalizeService } from './normalize.service';
import { CorrelateService } from './correlate.service';
import { DetectionAgent } from '../agents/detection.agent';
import { ExplanationAgent, ExplanationOutput } from '../agents/explanation.agent';
import { FixRecommendationAgent, FixRecommendation } from '../agents/fix.agent';
import { ScanInput } from '../scanners/base.scanner';
import { getScanners } from '../scanners';
import { logger } from '../configs/logger';
import { randomUUID } from 'crypto';
import { NormalizedAccessibilityIssue } from './types';

const SCAN_TIMEOUT_MS = 120000; // 2 minutes

// In-memory storage for scans (replace with database in production)
const scanStore = new Map<string, any>();

export class ScanService {
  private readonly scanners = getScanners();

  private readonly normalizeService = new NormalizeService();
  private readonly correlateService = new CorrelateService();

  private readonly detectionAgent = new DetectionAgent();
  private readonly explanationAgent = new ExplanationAgent();
  private readonly fixAgent = new FixRecommendationAgent();

  async runScan(input: ScanInput) {
    const startTime = Date.now();
    logger.info(`Starting scan for URL: ${input.url}`);

    try {
      // Wrap entire scan in timeout
      const result = await Promise.race([
        this.executeScan(input),
        this.timeoutPromise(SCAN_TIMEOUT_MS)
      ]);

      const duration = Date.now() - startTime;
      logger.info(`Scan completed in ${duration}ms`);

      return result;
    } catch (error) {
      logger.error('Scan failed:', error);
      throw error;
    }
  }

  private async executeScan(input: ScanInput) {
    const startTime = Date.now();
    
    // 1. Run scanners (FACTS)
    const rawResults = await Promise.all(
      this.scanners.map(scanner => 
        scanner.scan(input).catch(err => {
          const errorMsg = this.formatScannerError(err);
          logger.warn(`Scanner ${scanner.name}: ${errorMsg}`);
          return { 
            tool: scanner.name as any, 
            issues: [], 
            meta: { 
              durationMs: 0, 
              timestamp: new Date().toISOString(),
              error: errorMsg 
            } 
          };
        })
      )
    );

    const diagnostics = rawResults.map(result => ({
      tool: result.tool,
      issuesFound: result.issues.length,
      error: result.meta?.error
    }));

    // 2. Normalize
    const normalized = this.normalizeService.normalize(rawResults);

    // 3. Correlate
    const correlated = this.correlateService.correlate(normalized);

    // 4. Detection agent (summary)
    const detection = await this.detectionAgent.run(correlated);

    // 5. Explanation agent (LLM)
    const explanations = await this.explanationAgent.run(detection.issues).catch(err => {
      logger.error('Explanation agent failed:', err);
      return [];
    });

    // 6. Fix recommendation agent (LLM)
    const fixes = await this.fixAgent.run(detection.issues).catch(err => {
      logger.error('Fix agent failed:', err);
      return [];
    });

    const issuesWithInsights = this.attachInsights(
      detection.issues,
      explanations,
      fixes
    );

    const duration = Date.now() - startTime;
    const scanId = randomUUID();
    const timestamp = new Date().toISOString();
    
    // Get tools used from raw results
    const toolsUsed = rawResults
      .map(r => r.tool)
      .filter((tool, index, self) => self.indexOf(tool) === index);

    const scanResult = {
      id: scanId,
      url: input.url,
      timestamp,
      status: 'completed' as const,
      summary: {
        ...detection.summary,
        duration,
        toolsUsed
      },
      issues: issuesWithInsights,
      explanations,
      fixes,
      diagnostics
    };

    // Store scan result
    scanStore.set(scanId, scanResult);

    return scanResult;
  }

  getScanById(scanId: string) {
    return scanStore.get(scanId) || null;
  }

  getAllScans() {
    return Array.from(scanStore.values()).sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  private formatScannerError(err: any): string {
    const msg = err.message || String(err);

    // DNS/Network errors
    if (msg.includes('ERR_NAME_NOT_RESOLVED')) {
      return 'Unable to resolve domain (check URL format)';
    }
    if (msg.includes('ERR_CONNECTION_REFUSED') || msg.includes('ERR_TIMED_OUT')) {
      return 'Connection failed (site may be down or blocking requests)';
    }

    // CSP errors
    if (msg.includes('CSP') || msg.includes('Content Security Policy')) {
      return 'Site blocks script injection (strict CSP)';
    }

    // API/Config errors
    if (msg.includes('API_KEY') || msg.includes('Missing')) {
      return msg; // Keep original for config errors
    }

    // Generic timeout
    if (msg.includes('timeout') || msg.includes('Timeout')) {
      return 'Scanner timed out';
    }

    // For other errors, truncate to first line
    return msg.split('\n')[0].substring(0, 100);
  }

  deleteScan(scanId: string) {
    return scanStore.delete(scanId);
  }

  private timeoutPromise(ms: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(Object.assign(new Error('Scan timeout exceeded'), { status: 408 }));
      }, ms);
    });
  }

  private attachInsights(
    issues: NormalizedAccessibilityIssue[],
    explanations: ExplanationOutput[],
    fixes: FixRecommendation[]
  ) {
    const explanationMap = new Map(
      explanations.map(exp => [exp.issueId, exp])
    );

    const fixMap = new Map(
      fixes.map(fix => [fix.issueId, fix])
    );

    return issues.map(issue => {
      const explanation = explanationMap.get(issue.id);
      const fixRecommendation = fixMap.get(issue.id);

      const resolvedConfidence = this.deriveConfidenceScore(
        issue,
        explanation,
        fixRecommendation
      );

      let normalizedFixes = (fixRecommendation?.fixes || []).map((fix, index) => ({
        id: `${issue.id}-fix-${index}`,
        description: fix.description || fix.title,
        code: fix.codeAfter || fix.codeBefore || '',
        type: 'manual' as const,
        confidence: this.adjustFixConfidence(resolvedConfidence, fix.riskLevel)
      }));

      if (!normalizedFixes.length || normalizedFixes.every(fix => !fix.code || fix.code.includes('TODO'))) {
        const fallbackFix = this.buildHeuristicFix(issue, resolvedConfidence);
        if (fallbackFix) {
          normalizedFixes = [fallbackFix];
        }
      }

      const recommendations =
        fixRecommendation?.fixes?.map(fix => fix.description || fix.title) ||
        (normalizedFixes.length
          ? normalizedFixes.map(fix => fix.description)
          : explanation
          ? [explanation.explanation]
          : []);

      return {
        ...issue,
        confidence: resolvedConfidence,
        explanation: explanation
          ? {
              summary: explanation.explanation,
              impact: explanation.userImpact,
              recommendations,
              confidence: explanation.confidence ?? resolvedConfidence
            }
          : undefined,
        fixes: normalizedFixes
      };
    });
  }

  private adjustFixConfidence(base: number, riskLevel?: FixRecommendation['fixes'][number]['riskLevel']) {
    if (!riskLevel) {
      return Number(base.toFixed(2));
    }

    const penalty = riskLevel === 'high' ? 0.15 : riskLevel === 'medium' ? 0.07 : 0;
    return Math.max(0.2, Number((base - penalty).toFixed(2)));
  }

  private buildHeuristicFix(issue: NormalizedAccessibilityIssue, confidence: number) {
    const description = issue.description.toLowerCase();

    const createFix = (desc: string, code: string) => ({
      id: `${issue.id}-heuristic-fix`,
      description: desc,
      code,
      type: 'manual' as const,
      confidence
    });

    if (description.includes('submit button')) {
      return createFix(
        'Add a keyboard-focusable submit button so forms can be submitted by all users.',
        `<button type="submit" class="btn btn-primary">
  Submit
</button>`
      );
    }

    if (description.includes('aria-label') || description.includes('aria label')) {
      return createFix(
        'Provide an aria-label/labelledby reference describing the control for assistive tech.',
        `<button aria-label="Close dialog">
  <svg aria-hidden="true">...</svg>
</button>`
      );
    }

    if (description.includes('alt') && description.includes('image')) {
      return createFix(
        'Supply meaningful alternative text for the image.',
        `<img src="hero.jpg" alt="Customers collaborating at a desk" />`
      );
    }

    if (description.includes('contrast')) {
      return createFix(
        'Adjust colors to meet WCAG 2.1 contrast ratio of at least 4.5:1.',
        `.cta-button {
  color: #111827;          /* Darker text */
  background-color: #fcd34d; /* Higher contrast background */
}`
      );
    }

    if (description.includes('heading')) {
      return createFix(
        'Use semantic heading levels to communicate document structure.',
        `<h1>Main page heading</h1>
<section>
  <h2>Section heading</h2>
  <p>Content...</p>
</section>`
      );
    }

    if (description.includes('label') && description.includes('input')) {
      return createFix(
        'Associate labels with their inputs using for/id or aria-labelledby.',
        `<label for="email">Email address</label>
<input id="email" name="email" type="email" required />`
      );
    }

    return createFix(
      'Review the referenced element and update the markup/styles to satisfy the cited WCAG rule.',
      `<!-- Example fix -->
<!-- Replace with accessible markup for ${issue.selector || 'the affected element'} -->`
    );
  }

  private deriveConfidenceScore(
    issue: NormalizedAccessibilityIssue,
    explanation?: ExplanationOutput,
    fixRecommendation?: FixRecommendation
  ) {
    let score = issue.confidenceScore ?? 0.5;

    if (issue.severity === 'critical') {
      score += 0.05;
    }

    if (issue.occurrences > 1) {
      score += Math.min(0.08, (issue.occurrences - 1) * 0.015);
    }

    if (issue.tools.includes('nvda')) {
      score += 0.05;
    }

    if (fixRecommendation?.fixes?.some(fix => fix.codeAfter && !fix.codeAfter.includes('TODO'))) {
      score += 0.04;
    }

    if (explanation?.confidence !== undefined) {
      score = score * 0.6 + explanation.confidence * 0.4;
    }

    return Math.min(0.99, Math.max(0.2, Number(score.toFixed(2))));
  }
}
