// apps/backend/src/scanners/base.scanner.ts

export type ScannerType =
  | 'axe'
  | 'wave'
  | 'nvda'
  | 'pa11y'
  | 'lighthouse';

export interface ScanInput {
  url: string;
  componentPath?: string;      // Optional: React/Vue component
  viewport?: {
    width: number;
    height: number;
  };
}

export interface RawAccessibilityIssue {
  tool: ScannerType;
  ruleId?: string;
  message: string;
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  wcag?: string[];
  selector?: string;
  htmlSnippet?: string;
  metadata?: Record<string, any>;
}

export interface RawScanResult {
  tool: ScannerType;
  issues: RawAccessibilityIssue[];
  meta?: {
    durationMs: number;
    timestamp: string;
    error?: string;
  };
}

export abstract class BaseScanner {
  abstract readonly name: ScannerType;

  abstract scan(input: ScanInput): Promise<RawScanResult>;

  protected now(): string {
    return new Date().toISOString();
  }
}
