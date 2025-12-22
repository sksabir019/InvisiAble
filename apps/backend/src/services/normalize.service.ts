// apps/backend/src/services/normalize.service.ts

import crypto from 'crypto';
import {
  RawScanResult,
  RawAccessibilityIssue,
  ScannerType
} from '../scanners/base.scanner';
import { NormalizedAccessibilityIssue } from './types';

export class NormalizeService {
  normalize(results: RawScanResult[]): NormalizedAccessibilityIssue[] {
    const normalized: NormalizedAccessibilityIssue[] = [];

    for (const result of results) {
      for (const issue of result.issues) {
        normalized.push(this.normalizeIssue(issue));
      }
    }

    return normalized;
  }

  private normalizeIssue(
    issue: RawAccessibilityIssue
  ): NormalizedAccessibilityIssue {
    const id = this.generateStableId(issue);

    return {
      id,
      tools: [issue.tool],
      ruleId: issue.ruleId,
      wcag: issue.wcag ?? [],
      severity: issue.severity,
      selector: issue.selector,
      description: issue.message,
      userImpact: this.mapUserImpact(issue),
      confidenceScore: this.getBaseConfidence(issue),
      occurrences: 1,
      metadata: issue.metadata
    };
  }

  private getBaseConfidence(issue: RawAccessibilityIssue): number {
    const toolConfidence: Record<ScannerType, number> = {
      axe: 0.68,
      pa11y: 0.55,
      wave: 0.6,
      nvda: 0.72,
      lighthouse: 0.64
    };

    const severityBoost: Record<RawAccessibilityIssue['severity'], number> = {
      critical: 0.2,
      serious: 0.12,
      moderate: 0.06,
      minor: 0.02
    };

    const wcagBoost = (issue.wcag?.length ?? 0) > 0 ? 0.04 : 0;
    const selectorBoost = issue.selector ? 0.03 : 0;
    const metadataBoost = issue.metadata ? 0.01 : 0;

    const base = toolConfidence[issue.tool] ?? 0.5;

    const confidence = base + severityBoost[issue.severity] + wcagBoost + selectorBoost + metadataBoost;

    return Math.min(0.95, Number(confidence.toFixed(3)));
  }

  private generateStableId(issue: RawAccessibilityIssue): string {
    const key = [
      issue.ruleId,
      issue.selector,
      issue.message
    ].join('|');

    return crypto.createHash('sha256').update(key).digest('hex');
  }

  private mapUserImpact(issue: RawAccessibilityIssue): string {
    switch (issue.severity) {
      case 'critical':
        return 'Blocks assistive technology users from completing tasks.';
      case 'serious':
        return 'Causes major difficulties for screen reader or keyboard users.';
      case 'moderate':
        return 'Reduces usability for users with disabilities.';
      default:
        return 'Minor accessibility concern with limited impact.';
    }
  }
}
