import React from 'react';
import { ScanSummary as ScanSummaryType, ScannerDiagnostic } from '../types/scan.types';
import { ToolBadges } from './ToolBadges';

interface ScanSummaryProps {
  summary: ScanSummaryType;
  url?: string;
  timestamp?: string;
  diagnostics?: ScannerDiagnostic[];
}

const formatDiagnosticMessage = (diag: ScannerDiagnostic) => {
  if (diag.error) {
    return 'scanner unavailable';
  }
  if (diag.issuesFound > 0) {
    return 'reported';
  }
  return 'no findings';
};

export const ScanSummary: React.FC<ScanSummaryProps> = ({ summary, url, timestamp, diagnostics }) => {
  const severityData = [
    { label: 'Critical', count: summary.critical, color: '#dc2626', icon: '🔴' },
    { label: 'Serious', count: summary.serious, color: '#ea580c', icon: '🟠' },
    { label: 'Moderate', count: summary.moderate, color: '#f59e0b', icon: '🟡' },
    { label: 'Minor', count: summary.minor, color: '#3b82f6', icon: '🔵' },
  ];

  // Calculate total from severity counts
  const totalIssues = summary.critical + summary.serious + summary.moderate + summary.minor;

  const hasDiagnostics = diagnostics && diagnostics.length > 0;
  const trackedToolsSource = hasDiagnostics
    ? diagnostics?.map((diag) => diag.tool)
    : summary.toolsUsed;
  const trackedTools = trackedToolsSource?.map((tool) => tool.toUpperCase());
  const coverageLabel = trackedTools?.length
    ? trackedTools.join(', ')
    : 'No scanners executed';

  return (
    <div className="scan-summary">
      <div className="summary-header">
        <div>
          <h2 className="summary-title">Scan Summary</h2>
          {url && <p className="summary-url">{url}</p>}
          {timestamp && (
            <p className="summary-timestamp">
              {new Date(timestamp).toLocaleString()}
            </p>
          )}
        </div>
        {summary.toolsUsed && summary.toolsUsed.length > 0 && (
          <ToolBadges tools={summary.toolsUsed} />
        )}
      </div>

      <div className="summary-stats">
        <div className="stat-card total">
          <div className="stat-icon">📊</div>
          <div className="stat-value">{totalIssues}</div>
          <div className="stat-label">Total Issues</div>
        </div>

        {severityData.map((item) => (
          <div key={item.label} className={`stat-card ${item.label.toLowerCase()}`}>
            <div className="stat-icon">{item.icon}</div>
            <div className="stat-value">
              {item.count}
            </div>
            <div className="stat-label">{item.label}</div>
          </div>
        ))}
      </div>

      {summary.duration && (
        <div className="summary-footer">
          <span>⏱️ Scan completed in {(summary.duration / 1000).toFixed(2)}s</span>
        </div>
      )}

      {hasDiagnostics && (
        <div className="scanner-diagnostics">
          <div className="scanner-diagnostics-header">
            <h4>Scanner Coverage</h4>
            <span>Tracking {coverageLabel}</span>
          </div>
          <div className="scanner-diagnostics-grid">
            {diagnostics?.map((diag) => (
              <div
                key={diag.tool}
                className={`scanner-diagnostic ${
                  diag.error
                    ? 'scanner-diagnostic-error'
                    : diag.issuesFound > 0
                    ? 'scanner-diagnostic-ok'
                    : 'scanner-diagnostic-idle'
                }`}
              >
                <div className="scanner-diagnostic-title">{diag.tool.toUpperCase()}</div>
                <div className="scanner-diagnostic-body">
                  <span className="scanner-diagnostic-count">
                    {diag.issuesFound} {diag.issuesFound === 1 ? 'issue' : 'issues'}
                  </span>
                  <span className="scanner-diagnostic-message">
                    {formatDiagnosticMessage(diag)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

