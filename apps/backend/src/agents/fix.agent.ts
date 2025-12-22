import { BaseAgent } from './base-agent';
import { NormalizedAccessibilityIssue } from '../services/types';
import { getLLM } from '../ai/llm';
import { FIX_PROMPT } from '../ai/prompts/fix.prompt';
import { logger } from '../configs/logger';

export interface FixRecommendation {
  issueId: string;
  summary: string;
  fixes: Array<{
    title: string;
    description: string;
    codeBefore?: string;
    codeAfter: string;
    riskLevel: 'low' | 'medium' | 'high';
  }>;
  notes?: string;
}

export class FixRecommendationAgent extends BaseAgent<
  NormalizedAccessibilityIssue[],
  FixRecommendation[]
> {
  readonly name = 'fix-recommendation-agent';

  async run(issues: NormalizedAccessibilityIssue[]): Promise<FixRecommendation[]> {
    const llm = getLLM();
    const results: FixRecommendation[] = [];

    // Process high severity issues first
    const prioritized = issues
      .filter(i => ['critical', 'serious'].includes(i.severity))
      .slice(0, 5);

    for (const issue of prioritized) {
      try {
        const prompt = FIX_PROMPT.replace(
          '{{issue}}',
          JSON.stringify({
            id: issue.id,
            ruleId: issue.ruleId,
            description: issue.description,
            severity: issue.severity,
            wcag: issue.wcag,
            selector: issue.selector,
            metadata: issue.metadata
          }, null, 2)
        );

        const response = await llm.invoke(prompt);
        const raw = this.extractTextContent(response.content);

        const parsed = this.safeJsonParse(raw);

        results.push({
          issueId: issue.id,
          summary: parsed.summary || 'Fix recommendation',
          fixes: parsed.fixes || [],
          notes: parsed.notes
        });
      } catch (error: any) {
        const errorType = error?.message?.includes('quota') || error?.message?.includes('429')
          ? 'Rate limit reached'
          : error?.message?.includes('timeout')
          ? 'Request timed out'
          : 'AI request failed';
        logger.warn(`AI fix for issue ${issue.id.substring(0, 8)}: ${errorType}`);
        results.push({
          issueId: issue.id,
          summary: 'Manual fix required',
          fixes: [{
            title: 'Review and fix manually',
            description: issue.description,
            codeAfter: '// TODO: Implement accessibility fix',
            riskLevel: 'medium'
          }]
        });
      }
    }

    return results;
  }

  private extractTextContent(content: any): string {
    if (typeof content === 'string') {
      return content;
    }
    if (Array.isArray(content) && content[0] && typeof content[0] === 'object' && 'text' in content[0]) {
      return content[0].text;
    }
    return '';
  }

  private safeJsonParse(text: string): any {
    try {
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return {};
    }
  }
}
