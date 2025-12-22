// apps/backend/src/services/correlate.service.ts

import { NormalizedAccessibilityIssue } from './types';
import { ScannerType } from '../scanners/base.scanner';

export class CorrelateService {
  correlate(
    issues: NormalizedAccessibilityIssue[]
  ): NormalizedAccessibilityIssue[] {
    const issueMap = new Map<string, NormalizedAccessibilityIssue>();

    for (const issue of issues) {
      const existing = issueMap.get(issue.id);

      if (!existing) {
        issueMap.set(issue.id, {
          ...issue,
          confidenceScore: this.calculateConfidence(
            issue.tools,
            issue.confidenceScore,
            issue.occurrences
          )
        });
        continue;
      }

      // Merge
      existing.tools = this.mergeTools(existing.tools, issue.tools);
      existing.occurrences += issue.occurrences;
      existing.wcag = Array.from(new Set([...existing.wcag, ...issue.wcag]));
      const baseConfidence = Math.max(
        existing.confidenceScore ?? 0.4,
        issue.confidenceScore ?? 0.4
      );
      existing.confidenceScore = this.calculateConfidence(
        existing.tools,
        baseConfidence,
        existing.occurrences
      );
      existing.severity = this.escalateSeverity(
        existing.severity,
        issue.severity,
        existing.tools
      );
    }

    return Array.from(issueMap.values());
  }

  private mergeTools(
    a: ScannerType[],
    b: ScannerType[]
  ): ScannerType[] {
    return Array.from(new Set([...a, ...b]));
  }

  private calculateConfidence(
    tools: ScannerType[],
    baseScore = 0.4,
    occurrences = 1
  ): number {
    let score = baseScore;

    if (tools.length >= 2) score += 0.12;
    if (tools.includes('nvda')) score += 0.1;
    if (tools.includes('axe') && tools.includes('wave')) score += 0.05;

    if (occurrences > 1) {
      score += Math.min(0.1, (occurrences - 1) * 0.02);
    }

    return Math.min(score, 1);
  }

  private escalateSeverity(
    current: NormalizedAccessibilityIssue['severity'],
    incoming: NormalizedAccessibilityIssue['severity'],
    tools: ScannerType[]
  ): NormalizedAccessibilityIssue['severity'] {
    const severityRank = ['minor', 'moderate', 'serious', 'critical'];

    let highest =
      severityRank.indexOf(incoming) > severityRank.indexOf(current)
        ? incoming
        : current;

    // AXE + NVDA = critical
    if (tools.includes('axe') && tools.includes('nvda')) {
      highest = 'critical';
    }

    return highest;
  }
}
