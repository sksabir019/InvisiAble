export function normalizeSeverity(
  input?: string
): 'critical' | 'serious' | 'moderate' | 'minor' {
  switch (input) {
    case 'critical':
    case 'error':
      return 'critical';
    case 'serious':
      return 'serious';
    case 'moderate':
    case 'warning':
      return 'moderate';
    default:
      return 'minor';
  }
}
