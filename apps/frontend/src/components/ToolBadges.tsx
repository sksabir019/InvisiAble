import React from 'react';

interface ToolBadgesProps {
  tools: string[];
  className?: string;
}

export const ToolBadges: React.FC<ToolBadgesProps> = ({ tools, className = '' }) => {
  const getToolColor = (tool: string): string => {
    const toolLower = tool.toLowerCase();
    if (toolLower.includes('axe')) return 'tool-axe';
    if (toolLower.includes('wave')) return 'tool-wave';
    if (toolLower.includes('nvda')) return 'tool-nvda';
    if (toolLower.includes('lighthouse')) return 'tool-lighthouse';
    if (toolLower.includes('pa11y')) return 'tool-pa11y';
    return 'tool-default';
  };

  return (
    <div className={`tool-badges ${className}`}>
      {tools.map((tool) => (
        <span key={tool} className={`tool-badge ${getToolColor(tool)}`}>
          {tool}
        </span>
      ))}
    </div>
  );
};
