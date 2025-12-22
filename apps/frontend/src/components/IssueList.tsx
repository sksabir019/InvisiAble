import React, { useState, useMemo } from 'react';
import { Issue, SeverityLevel } from '../types/scan.types';
import { IssueItem } from './IssueItem';
import { sortBySeverity } from '../utils/severity';

interface IssueListProps {
  issues: Issue[];
  onIssueClick?: (issue: Issue) => void;
}

const getIssueTitle = (issue: Issue) => {
  return issue.title?.trim() || issue.ruleId || issue.description;
};

export const IssueList: React.FC<IssueListProps> = ({ issues, onIssueClick }) => {
  const [filter, setFilter] = useState<SeverityLevel | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredIssues = useMemo(() => {
    let filtered = issues;

    // Filter by severity
    if (filter !== 'all') {
      filtered = filtered.filter((issue) => issue.severity === filter);
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (issue) =>
          getIssueTitle(issue).toLowerCase().includes(term) ||
          (issue.description?.toLowerCase() || '').includes(term)
      );
    }

    return sortBySeverity(filtered);
  }, [issues, filter, searchTerm]);

  return (
    <div className="issue-list">
      <div className="issue-list-header">
        <h3>Issues ({filteredIssues.length})</h3>
        <div className="issue-filters">
          <input
            type="text"
            placeholder="Search issues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as SeverityLevel | 'all')}
            className="filter-select"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="serious">Serious</option>
            <option value="moderate">Moderate</option>
            <option value="minor">Minor</option>
          </select>
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="empty-state">
          <p>No issues found</p>
          {(filter !== 'all' || searchTerm) && (
            <button
              onClick={() => {
                setFilter('all');
                setSearchTerm('');
              }}
              className="btn-secondary"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <table className="issue-table">
          <thead>
            <tr>
              <th>Issue</th>
              <th>Severity</th>
              <th>WCAG</th>
              <th>Tools</th>
              <th>Confidence</th>
            </tr>
          </thead>
          <tbody>
            {filteredIssues.map((issue) => (
              <IssueItem
                key={issue.id}
                issue={{
                  id: issue.id,
                  title: getIssueTitle(issue),
                  severity: issue.severity,
                  wcagLevel: issue.wcag?.length
                    ? issue.wcag.join(', ')
                    : issue.wcagLevel,
                  tools: issue.tools,
                  confidence: issue.confidence,
                }}
                onClick={() => onIssueClick?.(issue)}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

