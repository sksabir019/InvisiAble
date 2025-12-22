import {
  BaseScanner,
  ScanInput,
  RawScanResult,
  RawAccessibilityIssue
} from './base.scanner';

/**
 * NVDA scanner is a BEHAVIOR VALIDATOR.
 * It does NOT detect new issues.
 * It INCREASES CONFIDENCE for existing issues.
 */
export class NvdaScanner extends BaseScanner {
  readonly name = 'nvda';

  async scan(_input: ScanInput): Promise<RawScanResult> {
    // Placeholder: NVDA requires OS-level scripting
    // Integration via:
    // - Playwright focus traversal
    // - NVDA speech log parsing
    // - External runner

    const issues: RawAccessibilityIssue[] = [];

    return {
      tool: 'nvda',
      issues,
      meta: {
        durationMs: 0,
        timestamp: this.now()
      }
    };
  }
}
