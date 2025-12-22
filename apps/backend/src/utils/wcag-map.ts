export function extractWcag(tags?: string[]): string[] {
  if (!tags) return [];
  return tags.filter(tag => tag.toLowerCase().startsWith('wcag'));
}
