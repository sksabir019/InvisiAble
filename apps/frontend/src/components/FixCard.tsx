import React, { useState } from 'react';

interface Fix {
  id: string;
  description: string;
  code: string;
  confidence?: number;
}

interface FixCardProps {
  fix: Fix;
  onApply?: (fixId: string) => void;
}

export const FixCard: React.FC<FixCardProps> = ({ fix, onApply }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(fix.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fix-card">
      <div className="fix-header">
        <p className="fix-description">{fix.description}</p>
        {fix.confidence !== undefined && (
          <span className="fix-confidence">
            Confidence: {Math.round(fix.confidence * 100)}%
          </span>
        )}
      </div>
      <div className="fix-code">
        <pre>
          <code>{fix.code}</code>
        </pre>
      </div>
      <div className="fix-actions">
        <button onClick={handleCopy} className="btn-secondary">
          {copied ? 'Copied!' : 'Copy Code'}
        </button>
        {onApply && (
          <button onClick={() => onApply(fix.id)} className="btn-primary">
            Apply Fix
          </button>
        )}
      </div>
    </div>
  );
};
