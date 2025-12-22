// Shared DTOs and types for scan functionality

export interface ScanRequest {
  url: string;
  tools?: string[];
  options?: ScanOptions;
}

export interface ScanOptions {
  includeScreenshots?: boolean;
  wcagLevel?: 'A' | 'AA' | 'AAA';
  timeout?: number;
}

export interface ScanResult {
  id: string;
  url: string;
  timestamp: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  summary: ScanSummary;
  issues: Issue[];
  diagnostics?: ScannerDiagnostic[];
}

export interface ScanSummary {
  totalIssues: number;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  duration?: number;
  toolsUsed: string[];
}

export interface ScannerDiagnostic {
  tool: string;
  issuesFound: number;
  error?: string;
}

export interface Issue {
  id: string;
  title?: string;
  description: string;
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  wcag?: string[];
  wcagLevel?: 'A' | 'AA' | 'AAA';
  wcagCriteria?: string[];
  tools: string[];
  ruleId?: string;
  selector?: string;
  element?: string;
  metadata?: Record<string, unknown>;
  userImpact?: string;
  htmlSnippet?: string;
  context?: string;
  explanation?: AIExplanation;
  fixes?: Fix[];
  confidence?: number;
}

export interface AIExplanation {
  summary: string;
  impact: string;
  recommendations: string[];
  confidence?: number;
}

export interface Fix {
  id: string;
  description: string;
  code: string;
  type: 'automated' | 'manual';
  confidence?: number;
}

export type SeverityLevel = 'critical' | 'serious' | 'moderate' | 'minor';

export interface ScanState {
  currentScan?: ScanResult;
  isLoading: boolean;
  error?: string;
}
