import { SeverityLevel } from '../types/scan.types';

export const SEVERITY_LEVELS: SeverityLevel[] = ['critical', 'serious', 'moderate', 'minor'];

export const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  critical: '#dc2626',
  serious: '#ea580c',
  moderate: '#f59e0b',
  minor: '#3b82f6',
};

export const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
};

export const getSeverityColor = (severity: SeverityLevel): string => {
  return SEVERITY_COLORS[severity] || '#6b7280';
};

export const getSeverityOrder = (severity: SeverityLevel): number => {
  return SEVERITY_ORDER[severity] ?? 999;
};

export const sortBySeverity = <T extends { severity: SeverityLevel }>(
  items: T[]
): T[] => {
  return [...items].sort((a, b) => {
    return getSeverityOrder(a.severity) - getSeverityOrder(b.severity);
  });
};

export const getSeverityLabel = (severity: SeverityLevel): string => {
  return severity.charAt(0).toUpperCase() + severity.slice(1);
};
