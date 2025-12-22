// Type declarations for pa11y
declare module 'pa11y' {
  interface Pa11yOptions {
    standard?: string;
    includeWarnings?: boolean;
    timeout?: number;
    chromeLaunchConfig?: any;
    screenCapture?: string;
  }

  interface Pa11yIssue {
    code: string;
    type: 'error' | 'warning' | 'notice';
    message: string;
    selector: string;
    context: string;
    runner: string;
    runnerExtras?: any;
  }

  interface Pa11yResults {
    issues: Pa11yIssue[];
    documentTitle: string;
    pageUrl: string;
  }

  function pa11y(url: string, options?: Pa11yOptions): Promise<Pa11yResults>;

  export = pa11y;
}
