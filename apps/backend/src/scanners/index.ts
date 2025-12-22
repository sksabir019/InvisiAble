import { AxeScanner } from './axe.scanner';
import { Pa11yScanner } from './pa11y.scanner';
import { WaveScanner } from './wave.scanner';
// import { LighthouseScanner } from './lighthouse.scanner'; // Disabled due to ESM compatibility issues with tsx
import { NvdaScanner } from './nvda.scanner';

export function getScanners() {
  return [
    new AxeScanner(),
    new Pa11yScanner(),
    new WaveScanner(),
    // new LighthouseScanner(), // Disabled due to ESM compatibility issues with tsx
    new NvdaScanner()
  ];
}
