// apps/backend/src/agents/detection.agent.ts

import { NormalizedAccessibilityIssue } from '../services/types';
import { BaseAgent } from './base-agent';

export interface DetectionAgentOutput {
  issues: NormalizedAccessibilityIssue[];
  summary: {
    total: number;
    critical: number;
    serious: number;
    moderate: number;
    minor: number;
  };
}

export class DetectionAgent extends BaseAgent<
  NormalizedAccessibilityIssue[],
  DetectionAgentOutput
> {
  readonly name = 'detection-agent';

  async run(
    issues: NormalizedAccessibilityIssue[]
  ): Promise<DetectionAgentOutput> {
    return {
      issues,
      summary: this.buildSummary(issues)
    };
  }

  private buildSummary(issues: NormalizedAccessibilityIssue[]) {
    return {
      total: issues.length,
      critical: issues.filter(i => i.severity === 'critical').length,
      serious: issues.filter(i => i.severity === 'serious').length,
      moderate: issues.filter(i => i.severity === 'moderate').length,
      minor: issues.filter(i => i.severity === 'minor').length
    };
  }
}
