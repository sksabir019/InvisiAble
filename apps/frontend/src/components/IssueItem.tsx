import React from 'react';

interface IssueItemProps {
  issue: {
    id: string;
    title: string;
    severity: string;
    wcagLevel?: string;
    tools: string[];
    confidence?: number;
  };
  onClick?: () => void;
}

export const IssueItem: React.FC<IssueItemProps> = ({ issue, onClick }) => {
  return (
    <tr className="issue-item" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <td>{issue.title}</td>
      <td>
        <span className={`severity-badge severity-${issue.severity.toLowerCase()}`}>
          {issue.severity}
        </span>
      </td>
      <td>{issue.wcagLevel || 'N/A'}</td>
      <td>
        <div className="tool-badges">
          {issue.tools.map((tool) => (
            <span key={tool} className="tool-badge">
              {tool}
            </span>
          ))}
        </div>
      </td>
      <td>
        <span className="confidence">
          {issue.confidence !== undefined ? `${Math.round(issue.confidence * 100)}%` : '--'}
        </span>
      </td>
    </tr>
  );
};
