import React, { useMemo } from 'react';
import { Issue } from '../types/scan.types';
import { FixCard } from './FixCard';
import { ToolBadges } from './ToolBadges';
import { ConfidenceMeter } from './ConfidenceMeter';

interface IssueDetailProps {
  issue: Issue;
  onClose?: () => void;
}

export const IssueDetail: React.FC<IssueDetailProps> = ({ issue, onClose }) => {
  const aiFixSteps = useMemo(() => {
    if (issue.explanation?.recommendations?.length) {
      return issue.explanation.recommendations;
    }
    if (issue.fixes?.length) {
      return issue.fixes.map((fix) => fix.description);
    }
    return [];
  }, [issue.explanation?.recommendations, issue.fixes]);

  const primaryFix = issue.fixes && issue.fixes.length > 0 ? issue.fixes[0] : null;

  return (
    <div className="issue-detail">
      <div className="issue-detail-header">
        <div>
          <h2>{issue.ruleId || issue.title || 'Accessibility Issue'}</h2>
          <div className="issue-meta">
            <span className={`severity-badge severity-${issue.severity.toLowerCase()}`}>
              {issue.severity.toUpperCase()}
            </span>
            {issue.wcag && issue.wcag.length > 0 && (
              <span className="wcag-badge">WCAG: {issue.wcag.join(', ')}</span>
            )}
            <ToolBadges tools={issue.tools} />
            {issue.confidence && (
              <span className="confidence-badge">{Math.round(issue.confidence * 100)}% confidence</span>
            )}
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="close-button" aria-label="Close">
            ✕
          </button>
        )}
      </div>

      <div className="issue-detail-body">
        <section className="detail-section">
          <h3>📋 Description</h3>
          <p className="description-text">{issue.description || 'No description available'}</p>
        </section>

        {issue.userImpact && (
          <section className="detail-section">
            <h3>👤 User Impact</h3>
            <div className="impact-card">
              <p>{issue.userImpact}</p>
            </div>
          </section>
        )}

        {aiFixSteps.length > 0 && (
          <section className="detail-section">
            <h3>🛠️ How to Fix</h3>
            <div className="how-to-fix-card">
              <span className="ai-hint">AI-generated remediation plan</span>
              <ol className="fix-steps">
                {aiFixSteps.map((step, index) => (
                  <li key={`${step}-${index}`} className="fix-step">
                    <span className="step-index">{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>

              {primaryFix?.code && (
                <div className="fix-snippet">
                  <div className="fix-snippet-header">
                    <span>Recommended Code Snippet</span>
                    <span className="fix-snippet-confidence">
                      Confidence: {Math.round((primaryFix.confidence || 0) * 100)}%
                    </span>
                  </div>
                  <pre className="code-block">
                    <code>{primaryFix.code}</code>
                  </pre>
                </div>
              )}
            </div>
          </section>
        )}

        {issue.selector && (
          <section className="detail-section">
            <h3>🎯 CSS Selector</h3>
            <code className="code-block">{issue.selector}</code>
          </section>
        )}

        {issue.htmlSnippet && (
          <section className="detail-section">
            <h3>📄 HTML Snippet</h3>
            <pre className="code-block html-snippet">{issue.htmlSnippet}</pre>
          </section>
        )}

        {issue.metadata && Object.keys(issue.metadata).length > 0 && (
          <section className="detail-section">
            <h3>ℹ️ Additional Information</h3>
            <div className="metadata-grid">
              {Object.entries(issue.metadata).map(([key, value]) => (
                <div key={key} className="metadata-item">
                  <strong>{key}:</strong> {String(value)}
                </div>
              ))}
            </div>
          </section>
        )}

        {issue.wcagCriteria && issue.wcagCriteria.length > 0 && (
          <section className="detail-section">
            <h3>WCAG Criteria</h3>
            <div className="criteria-list">
              {issue.wcagCriteria.map((criteria) => (
                <span key={criteria} className="criteria-badge">
                  {criteria}
                </span>
              ))}
            </div>
          </section>
        )}

        {issue.explanation && (
          <section className="detail-section">
            <h3>AI Explanation</h3>
            <div className="explanation-card">
              <p className="explanation-summary">{issue.explanation.summary}</p>
              
              <div className="explanation-impact">
                <h4>User Impact</h4>
                <p>{issue.explanation.impact}</p>
              </div>

              {issue.explanation.recommendations && 
               issue.explanation.recommendations.length > 0 && (
                <div className="explanation-recommendations">
                  <h4>Recommendations</h4>
                  <ul>
                    {issue.explanation.recommendations.map((rec) => (
                      <li key={rec}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {issue.explanation?.confidence !== undefined && (
                <ConfidenceMeter confidence={issue.explanation.confidence} />
              )}
            </div>
          </section>
        )}

        {issue.fixes && issue.fixes.length > 0 && (
          <section className="detail-section">
            <h3>Suggested Fixes</h3>
            <div className="fixes-list">
              {issue.fixes.map((fix) => (
                <FixCard key={fix.id} fix={fix} />
              ))}
            </div>
          </section>
        )}

        {issue.context && (
          <section className="detail-section">
            <h3>Context</h3>
            <pre className="code-block">{issue.context}</pre>
          </section>
        )}
      </div>
    </div>
  );
};

