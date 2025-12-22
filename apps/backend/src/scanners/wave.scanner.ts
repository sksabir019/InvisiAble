import axios, { AxiosError } from 'axios';
import {
  BaseScanner,
  ScanInput,
  RawScanResult,
  RawAccessibilityIssue
} from './base.scanner';

export class WaveScanner extends BaseScanner {
  readonly name = 'wave';

  async scan(input: ScanInput): Promise<RawScanResult> {
    const start = Date.now();

    try {
      const apiKey = process.env.WAVE_API_KEY;
      if (!apiKey) {
        throw new Error('Missing WAVE_API_KEY environment variable');
      }

      const response = await axios.get('https://wave.webaim.org/api/request', {
        params: {
          key: apiKey,
          url: input.url,
          reporttype: 4
        }
      });

      const data = response.data ?? {};

      const apiErrorCode = data?.status?.errorcode;
      if (typeof apiErrorCode === 'number' && apiErrorCode !== 0) {
        const message =
          data?.status?.message ||
          data?.status?.errortype ||
          'Unknown WAVE API error';
        throw new Error(`WAVE API error (${apiErrorCode}): ${message}`);
      }

      const issues: RawAccessibilityIssue[] = [];
      this.collectIssuesFromCategory(data?.categories?.error?.items, 'serious', issues);
      this.collectIssuesFromCategory(data?.categories?.contrast?.items, 'critical', issues);

      return {
        tool: 'wave',
        issues,
        meta: {
          durationMs: Date.now() - start,
          timestamp: this.now()
        }
      };
    } catch (error) {
      throw new Error(this.formatWaveError(error));
    }
  }

  private collectIssuesFromCategory(
    items: Record<string, any> | undefined,
    severity: RawAccessibilityIssue['severity'],
    accumulator: RawAccessibilityIssue[]
  ) {
    if (!items) {
      return;
    }

    Object.values<any>(items).forEach(item => {
      accumulator.push({
        tool: 'wave',
        ruleId: item.id,
        message: item.description,
        severity,
        selector: item.selector,
        wcag: item.guidelines
      });
    });
  }

  private formatWaveError(error: unknown) {
    if ((error as AxiosError)?.isAxiosError) {
      const axiosError = error as AxiosError<{ status?: { message?: string } }>;
      return (
        axiosError.response?.data?.status?.message ||
        axiosError.message ||
        'WAVE request failed'
      );
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'WAVE scanner failed';
  }
}
