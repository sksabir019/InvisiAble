import { BaseAgent } from './base-agent';
import { NormalizedAccessibilityIssue } from '../services/types';
import { getLLM } from '../ai/llm';
import { EXPLANATION_PROMPT } from '../ai/prompts/explanation.prompt';
import { logger } from '../configs/logger';

export interface ExplanationOutput {
  issueId: string;
  explanation: string;
  wcagReference?: string;
  userImpact: string;
  confidence?: number;
}

export class ExplanationAgent extends BaseAgent<
  NormalizedAccessibilityIssue[],
  ExplanationOutput[]
> {
  readonly name = 'explanation-agent';

  async run(issues: NormalizedAccessibilityIssue[]): Promise<ExplanationOutput[]> {
    const llm = getLLM();
    const results: ExplanationOutput[] = [];

    // Process in batches to avoid rate limits
    for (const issue of issues.slice(0, 10)) {
      try {
        const prompt = EXPLANATION_PROMPT.replace(
          '{{issue}}',
          JSON.stringify({
            id: issue.id,
            ruleId: issue.ruleId,
            description: issue.description,
            severity: issue.severity,
            wcag: issue.wcag,
            selector: issue.selector
          }, null, 2)
        );

        const response = await llm.invoke(prompt);
        const raw = this.extractTextContent(response.content);

        const parsed = this.safeJsonParse(raw);

        results.push({
          issueId: issue.id,
          explanation: parsed.explanation || 'No explanation available',
          wcagReference: parsed.wcagReference,
          userImpact: parsed.userImpact || issue.userImpact,
          confidence: this.normalizeConfidence(parsed.confidence)
        });
      } catch (error: any) {
        const errorType = error?.message?.includes('quota') || error?.message?.includes('429')
          ? 'Rate limit reached'
          : error?.message?.includes('timeout')
          ? 'Request timed out'
          : 'AI request failed';
        logger.warn(`AI explanation for issue ${issue.id.substring(0, 8)}: ${errorType}`);
        results.push({
          issueId: issue.id,
          explanation: issue.description,
          userImpact: issue.userImpact,
          confidence: undefined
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
      // Remove markdown code fences if present
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return {};
    }
  }

  private normalizeConfidence(value: unknown): number | undefined {
    const numeric = typeof value === 'string' ? Number(value) : value;
    if (typeof numeric !== 'number' || Number.isNaN(numeric)) {
      return undefined;
    }
    return Math.min(1, Math.max(0, Number(numeric)));
  }
}
