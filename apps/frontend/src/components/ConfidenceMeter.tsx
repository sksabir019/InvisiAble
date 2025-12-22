import React from 'react';

interface ConfidenceMeterProps {
  confidence: number;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export const ConfidenceMeter: React.FC<ConfidenceMeterProps> = ({
  confidence,
  showLabel = true,
  size = 'medium',
}) => {
  const percentage = Math.round(confidence * 100);
  
  const getColor = (value: number): string => {
    if (value >= 80) return '#10b981'; // green
    if (value >= 60) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  const getLabel = (value: number): string => {
    if (value >= 90) return 'Very High';
    if (value >= 75) return 'High';
    if (value >= 50) return 'Medium';
    return 'Low';
  };

  const color = getColor(percentage);
  const sizeClass = `confidence-meter-${size}`;

  return (
    <div className={`confidence-meter ${sizeClass}`}>
      <div className="confidence-meter-label-row">
        <span className="confidence-label">AI Confidence</span>
        <span className="confidence-value" style={{ color }}>
          {percentage}%
        </span>
      </div>
      <div className="confidence-bar-container">
        <div
          className="confidence-bar-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
        />
      </div>
      {showLabel && (
        <span className="confidence-description">{getLabel(percentage)}</span>
      )}
    </div>
  );
};

