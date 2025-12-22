// apps/backend/src/services/types.ts

import { ScannerType } from '../scanners/base.scanner';

export interface NormalizedAccessibilityIssue {
  id: string;                             // stable hash
  tools: ScannerType[];                   // contributing tools
  ruleId?: string;
  wcag: string[];
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  selector?: string;
  componentPath?: string;
  description: string;
  userImpact: string;
  confidenceScore: number;                // 0 → 1
  occurrences: number;
  metadata?: Record<string, any>;
}
