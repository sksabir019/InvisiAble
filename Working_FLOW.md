# InvisiAble Scan Flow Documentation
## Complete Flow: From URL Submission to Results Display

This document explains the end-to-end flow when a user enters a URL and initiates an accessibility scan.

---

## High-Level Overview

When you enter a URL and click "Start Scan":

1. **Frontend request**: The React dashboard calls `scanService.startScan()` which POSTs `{ url }` to `POST /api/scan`. The UI shows a loading state.

2. **Backend orchestration**: `ScanController.scan()` forwards the URL to `ScanService.runScan()`, which:
    - Runs each configured scanner (Playwright/Axe, Pa11y CLI, WAVE API, NVDA placeholder) in parallel with timeouts and per-tool error trapping
    - Normalizes all raw issues into a common shape (severity, WCAG tags, base confidence)
    - Correlates duplicates so the same problem found by multiple tools merges into one issue with raised confidence
    - Calls AI agents for explanations and fix recommendations; if AI doesn't return usable code, a heuristic fallback generates fixes
    - Stores the finished scan in memory and returns it to the client

3. **Frontend rendering**: The Zustand store saves the scan result and navigates to `/scan-result/:scanId`, displaying:
    - **ScanSummary**: severity stats, runtime, and scanner-coverage cards
    - **IssueList**: sortable/filterable table of issues
    - **IssueDetail**: descriptions, AI How-to-Fix steps, WCAG references, and confidence scores
    - Header buttons for exporting JSON reports or sharing links

4. **Recent scans**: The dashboard caches latest scans. Clicking a card navigates back to `/scan-result/:id`, falling back to cached data if the server has restarted.

---

## 1. Frontend: User Submission

### Entry Point: Dashboard Component
**File:** `apps/frontend/src/pages/Dashboard.tsx`

1. User enters a URL in the `ScanForm` component
2. User clicks "Start Scan" button
3. `handleScanSubmit()` is triggered:
    ```typescript
    const handleScanSubmit = async (url: string) => {
      const scan = await startScan(url);
      if (scan?.id) {
         navigate(`/scan-result/${scan.id}`);
      }
    }
    ```

### State Management: Zustand Store
**File:** `apps/frontend/src/store/scan.store.ts`

The `startScan` action:
- Sets `isLoading: true`
- Calls `scanService.startScan({ url })`
- On success: stores result in `currentScan` and adds to `scans` array
- On error: sets error message for display
- Navigates to results page with scan ID

### API Service Layer
**File:** `apps/frontend/src/services/scan.service.ts`

```typescript
async startScan(request: ScanRequest): Promise<ScanResult> {
  const response = await api.post<ScanResult>('/api/scan', request);
  return response.data;
}
```

- Uses Axios instance configured with 2-minute timeout
- Base URL: `http://localhost:4000` (configurable via `VITE_API_URL`)
- Sends POST request to backend

---

## 2. Backend: Request Handling

### API Route
**File:** `apps/backend/src/routes/scan.routes.ts`

```typescript
router.post('/', validateScan, ScanController.scan);
```

Request flows through:
1. **Validation Middleware** (`validateScan`) - ensures URL is present and valid
2. **Controller** - orchestrates the scan operation

### Controller Layer
**File:** `apps/backend/src/controllers/scan.controller.ts`

```typescript
static async scan(req: Request, res: Response, next: NextFunction) {
  const { url } = req.body;
  const result = await scanService.runScan({ url });
  res.json(result);
}
```

- Extracts URL from request body
- Delegates to `ScanService`
- Returns JSON response
- Errors handled by Express error middleware

---

## 3. Backend: Scan Execution Pipeline

### Main Orchestrator: ScanService
**File:** `apps/backend/src/services/scan.service.ts`

#### Phase 1: Run All Scanners (Parallel)
```typescript
const rawResults = await Promise.all(
  this.scanners.map(scanner => 
     scanner.scan(input).catch(err => {
        // Individual scanner failures don't crash entire scan
        return { tool: scanner.name, issues: [], meta: { error: err.message } };
     })
  )
);
```

**Active Scanners:**
- **Axe Scanner** (`axe.scanner.ts`)
- **Pa11y Scanner** (`pa11y.scanner.ts`)
- **WAVE Scanner** (`wave.scanner.ts`)
- **NVDA Scanner** (`nvda.scanner.ts`) - placeholder, returns empty

#### Phase 2: Axe Scanner Execution
**File:** `apps/backend/src/scanners/axe.scanner.ts`

1. Launch headless Chromium via Playwright
2. Navigate to target URL (`waitUntil: 'networkidle'`)
3. Inject `axe-core` library:
    - First tries file-based injection (CSP-friendly)
    - Falls back to inline script injection
    - Throws descriptive error if both fail
4. Execute in page context:
    ```typescript
    const axeResults = await page.evaluate(async () => {
      const axe = (globalThis as { axe?: { run: () => Promise<any> } }).axe;
      return axe.run();
    });
    ```
5. Map violations to standardized `RawAccessibilityIssue` format:
    - Extract rule ID, description, severity (impact)
    - Filter WCAG tags
    - Capture selector and HTML snippet
    - Include help URL and metadata
6. Close browser in `finally` block
7. Return results with timing metadata

**Error Handling:**
- CSP violations: reported in diagnostics
- Timeout: caught by parent promise wrapper
- Invalid URL: navigation errors bubble up

#### Phase 3: Pa11y Scanner Execution
**File:** `apps/backend/src/scanners/pa11y.scanner.ts`

1. Call Pa11y CLI library with:
    - Standard: `WCAG2AA`
    - Include warnings
    - 30-second timeout
2. Map Pa11y issues:
    - `error` → `critical` severity
    - `warning` → `moderate` severity
    - `notice` → `minor` severity
3. Extract WCAG references from rule codes
4. Return standardized issues

#### Phase 4: WAVE Scanner Execution
**File:** `apps/backend/src/scanners/wave.scanner.ts`

1. Check for `WAVE_API_KEY` environment variable
2. Make HTTP request to WAVE API:
    ```typescript
    axios.get('https://wave.webaim.org/api/request', {
      params: { key: apiKey, url: input.url, reporttype: 4 }
    });
    ```
3. Validate API response (check for error codes)
4. Extract issues from multiple categories:
    - `categories.error.items` → `serious` severity
    - `categories.contrast.items` → `critical` severity
5. Handle errors gracefully:
    - Missing API key: descriptive error
    - API failures: include response message

**Diagnostics Output:**
Each scanner returns metadata including:
- Tool name
- Issue count
- Duration (ms)
- Error message (if failed)

---

## 4. Backend: Data Processing

### Step 1: Normalization
**File:** `apps/backend/src/services/normalize.service.ts`

Converts raw scanner output to unified format:

```typescript
interface NormalizedAccessibilityIssue {
  id: string;              // SHA-256 hash of ruleId + selector + message
  tools: ScannerType[];    // ["axe", "pa11y"]
  ruleId?: string;
  wcag: string[];
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  selector?: string;
  description: string;
  userImpact: string;
  confidenceScore: number; // 0.0 to 1.0
  occurrences: number;
  metadata?: Record<string, any>;
}
```

**Base Confidence Calculation:**
- **Tool-specific baseline:**
  - Axe: 0.68
  - Pa11y: 0.55
  - WAVE: 0.60
  - NVDA: 0.72
  - Lighthouse: 0.64

- **Severity boost:**
  - Critical: +0.20
  - Serious: +0.12
  - Moderate: +0.06
  - Minor: +0.02

- **Additional factors:**
  - Has WCAG references: +0.04
  - Has CSS selector: +0.03
  - Has metadata: +0.01

**Example:**
```
Axe critical issue with WCAG + selector = 0.68 + 0.20 + 0.04 + 0.03 = 0.95
```

### Step 2: Correlation
**File:** `apps/backend/src/services/correlate.service.ts`

Merges duplicate issues found by multiple tools:

1. **Grouping:** Issues with identical IDs (hash) are merged
2. **Tool aggregation:** Combines tool arrays (e.g., `["axe", "pa11y"]`)
3. **Occurrence counting:** Increments for each duplicate
4. **WCAG merging:** Unions all WCAG references
5. **Confidence recalculation:**
    ```typescript
    base + (tools.length >= 2 ? 0.12 : 0) 
          + (hasNVDA ? 0.1 : 0)
          + (hasAxeAndWave ? 0.05 : 0)
          + ((occurrences - 1) * 0.02)
    ```
6. **Severity escalation:**
    - Takes highest severity from all instances
    - If Axe + NVDA both report → force `critical`

**Result:** Deduplicated issues with boosted confidence

### Step 3: Detection Agent
**File:** `apps/backend/src/agents/detection.agent.ts`

Simple aggregation:
- Counts issues by severity
- Calculates total
- No LLM involved (just metadata)

Returns:
```typescript
{
  issues: NormalizedAccessibilityIssue[],
  summary: { total, critical, serious, moderate, minor }
}
```

### Step 4: Explanation Agent (AI)
**File:** `apps/backend/src/agents/explanation.agent.ts`

For each issue (up to 10):

1. **Build prompt:**
    ```typescript
    EXPLANATION_PROMPT.replace('{{issue}}', JSON.stringify({
      id, ruleId, description, severity, wcag, selector
    }))
    ```

2. **Call LLM** (Groq/OpenAI):
    - Model: Mixtral or GPT-4
    - Returns JSON with:
      - `explanation` (human-friendly description)
      - `wcagReference` (guideline citation)
      - `userImpact` (assistive tech consequences)
      - `confidence` (AI's certainty, 0-1)

3. **Parse response:**
    - Strip markdown code fences
    - Parse JSON
    - Normalize confidence value (clamp 0-1)

4. **Fallback on error:** Return issue description as explanation

**Example output:**
```json
{
  "issueId": "abc123...",
  "explanation": "This form lacks accessible labels, making it impossible for screen readers to announce field purpose.",
  "wcagReference": "WCAG 2.1 Level A: 4.1.2 Name, Role, Value",
  "userImpact": "Screen reader users cannot complete the form",
  "confidence": 0.87
}
```

### Step 5: Fix Recommendation Agent (AI)
**File:** `apps/backend/src/agents/fix.agent.ts`

For high-severity issues (critical/serious, up to 5):

1. **Build prompt:**
    ```typescript
    FIX_PROMPT.replace('{{issue}}', JSON.stringify({
      id, ruleId, description, severity, wcag, selector, metadata
    }))
    ```

2. **Call LLM:**
    Returns JSON with:
    - `summary` (fix overview)
    - `fixes[]` array:
      - `title`
      - `description`
      - `codeBefore` (optional)
      - `codeAfter` (required)
      - `riskLevel` ("low" | "medium" | "high")
    - `notes` (additional context)

3. **Validate code:**
    - Check if `codeAfter` contains actual implementation
    - Reject placeholder patterns like `TODO`, `// implement`, etc.

4. **Fallback on failure:** Return manual review recommendation

**Example output:**
```json
{
  "issueId": "abc123...",
  "summary": "Add accessible label to form input",
  "fixes": [{
     "title": "Associate label with input",
     "description": "Use for/id attributes to create explicit association",
     "codeBefore": "<input name='email'>",
     "codeAfter": "<label for='email'>Email:</label>\n<input id='email' name='email'>",
     "riskLevel": "low"
  }],
  "notes": "Ensure ID is unique on page"
}
```

### Step 6: Insight Attachment
**File:** `apps/backend/src/services/scan.service.ts` (`attachInsights()`)

For each issue:

1. **Match AI outputs:**
    - Find explanation by issue ID
    - Find fix recommendation by issue ID

2. **Calculate final confidence:**
    ```typescript
    base = correlatedConfidence
    + (severity === 'critical' ? 0.05 : 0)
    + (occurrences > 1 ? min(0.08, (occurrences-1) * 0.015) : 0)
    + (hasNVDA ? 0.05 : 0)
    + (hasValidFixes ? 0.04 : 0)
    
    if (hasAIExplanation) {
      final = base * 0.6 + aiConfidence * 0.4
    }
    ```

3. **Build normalized fixes:**
    - Extract code from AI recommendations
    - Adjust confidence based on risk level:
      - High risk: -0.15
      - Medium risk: -0.07
      - Low risk: no penalty

4. **Apply heuristic fallback** if no valid AI fixes:
    - Pattern match on issue description
    - Generate targeted code snippet (e.g., alt text, aria-label, contrast fix)
    - Examples:
      ```typescript
      // Submit button missing
      <button type="submit" class="btn btn-primary">Submit</button>
      
      // Image missing alt
      <img src="hero.jpg" alt="Customers collaborating at a desk" />
      
      // Contrast issue
      .cta-button { color: #111827; background-color: #fcd34d; }
      ```

5. **Build explanation object:**
    ```typescript
    explanation: {
      summary: aiExplanation,
      impact: userImpact,
      recommendations: fixDescriptions,
      confidence: finalConfidence
    }
    ```

**Final issue structure:**
```typescript
{
  ...normalizedIssue,
  confidence: 0.82,
  explanation: { summary, impact, recommendations, confidence },
  fixes: [{ id, description, code, type, confidence }]
}
```

---

## 5. Backend: Response Assembly

### Generate Scan Result
**File:** `apps/backend/src/services/scan.service.ts` (`executeScan()`)

1. **Create unique scan ID:** `randomUUID()`
2. **Extract tools used:** Unique list from raw results
3. **Build diagnostics:**
    ```typescript
    diagnostics: [{
      tool: 'axe',
      issuesFound: 15,
      error: undefined
    }, {
      tool: 'wave',
      issuesFound: 0,
      error: 'Missing WAVE_API_KEY environment variable'
    }]
    ```

4. **Assemble final response:**
    ```typescript
    {
      id: scanId,
      url: input.url,
      timestamp: new Date().toISOString(),
      status: 'completed',
      summary: {
         totalIssues: 42,
         critical: 5,
         serious: 12,
         moderate: 20,
         minor: 5,
         duration: 8450,  // ms
         toolsUsed: ['axe', 'pa11y', 'wave', 'nvda']
      },
      issues: enrichedIssuesArray,
      explanations: aiExplanations,
      fixes: aiFixRecommendations,
      diagnostics: scannerDiagnostics
    }
    ```

5. **Store in memory:** `scanStore.set(scanId, scanResult)`
6. **Return to client**

**Note:** In-memory storage means data is lost on server restart. Production would use MongoDB/PostgreSQL.

---

## 6. Frontend: Result Processing

### Store Update
**File:** `apps/frontend/src/store/scan.store.ts`

On successful response:
1. Sets `currentScan` to result
2. Prepends to `scans` array (for Recent Scans)
3. Clears loading state
4. Returns result to component

### Navigation
**File:** `apps/frontend/src/pages/Dashboard.tsx`

```typescript
if (scan?.id) {
  navigate(`/scan-result/${scan.id}`);
}
```

Router transitions to: `/scan-result/3262fc56-c9b1-48b5-b836-3eaf1965d566`

---

## 7. Frontend: Results Display

### Scan Result Page
**File:** `apps/frontend/src/pages/ScanResult.tsx`

#### Mount Phase:
1. Extract `scanId` from URL params
2. Call `getScanById(scanId)`:
    - First checks local cache
    - Then fetches from API
    - Falls back to cache if API returns 404 (server restarted)

#### Render Structure:

**A. Header Section**
- Back button → Dashboard
- Export button → Downloads JSON report
- Share button → Clipboard/Web Share API

**B. Scan Summary**
**Component:** `apps/frontend/src/components/ScanSummary.tsx`

Displays:
1. **URL and timestamp**
2. **Severity cards:**
    - Total issues (gradient purple)
    - Critical (red gradient)
    - Serious (orange gradient)
    - Moderate (yellow gradient)
    - Minor (blue gradient)
    - Each shows icon, count, label
    - Hover effect: lift and shadow

3. **Scanner Coverage section:**
    - Title: "SCANNER COVERAGE"
    - Subtitle: "Tracking AXE, PA11Y, WAVE, NVDA"
    - Grid of scanner cards:
      ```
      [AXE: 15 issues - reported]
      [PA11Y: 85 issues - reported]
      [WAVE: 0 issues - scanner unavailable]
      [NVDA: 0 issues - no findings]
      ```
    - Color coding:
      - Green gradient: reported issues
      - Grey gradient: no findings
      - Red gradient: scanner unavailable
    - Shows short status (not verbose error)

4. **Duration footer:** "Scan completed in 8.45s"

**C. Issue List**
**Component:** `apps/frontend/src/components/IssueList.tsx`

Features:
1. **Search bar:** Filters by title or description
2. **Severity dropdown:** "All Severities" | "Critical" | "Serious" | "Moderate" | "Minor"
3. **Sortable table:**

| **Issue** | **Severity** | **WCAG** | **Tools** | **Confidence** |
|-----------|-------------|----------|-----------|----------------|
| Form elements must have labels | 🔴 CRITICAL | wcag2aa, wcag412 | axe, pa11y | 88% |

- **Issue column:** Shows `issue.title || issue.ruleId || issue.description`
- **Severity:** Badge with gradient + border
- **WCAG:** Joins `issue.wcag[]` array or shows `issue.wcagLevel`
- **Tools:** Dark chip badges for each tool
- **Confidence:** Percentage or "--" if undefined

4. **Row click:** Opens detail panel

**D. Issue Detail**
**Component:** `apps/frontend/src/components/IssueDetail.tsx`

Structure:
1. **Header:**
    - Issue title (large, bold)
    - Close button (X)
    - Meta badges: Severity, WCAG, Tools, Confidence

2. **Description section:**
    - Full text of issue
    - User-friendly language

3. **Impact card** (purple gradient):
    - How this affects users
    - From AI explanation or normalized default

4. **How to Fix section** (blue gradient card):
    - "AI-POWERED RECOMMENDATIONS" label
    - Numbered steps:
      ```
      1. Add aria-label attribute to the button element
      2. Ensure label describes the button's purpose
      3. Test with screen reader
      ```
    - Code snippet box:
      ```html
      <button aria-label="Close dialog">
         <svg aria-hidden="true">...</svg>
      </button>
      ```
    - Confidence badge: "87% confidence"

5. **Technical details:**
    - Selector (CSS path)
    - HTML snippet
    - Metadata grid (help URL, etc.)

---

## 8. User Actions

### Export Report
1. User clicks "Export Report"
2. Button shows "Preparing…"
3. Frontend calls: `GET /api/scan/:scanId/export?format=json`
4. Backend returns JSON file with headers:
    ```
    Content-Type: application/json
    Content-Disposition: attachment; filename="scan-3262fc56.json"
    ```
5. Frontend creates blob URL and triggers download
6. Shows feedback: "Export ready. Check your downloads."
7. Auto-dismisses after 4 seconds

### Share Scan
1. User clicks "Share"
2. Button shows "Sharing…"
3. Frontend checks capabilities:
    - **If** `navigator.share` exists: Opens native share sheet
    - **Else if** `navigator.clipboard`: Copies URL to clipboard
    - **Else**: Shows URL in banner
4. Shows feedback: "Link copied to clipboard."
5. URL format: `http://localhost:5173/scan-result/3262fc56-c9b1-48b5-b836-3eaf1965d566`

### View Recent Scan
1. User clicks scan card on Dashboard
2. Navigates to `/scan-result/:scanId`
3. `getScanById()` checks local cache first
4. If API returns 404 but cache exists: uses cached data
5. If no cache: shows error state
6. Displays full results as above

---

## 9. Error Handling

### Scanner Failures
- **CSP violations (Axe):** Logged in diagnostics, card shows "scanner unavailable"
- **Missing API key (WAVE):** Clear error message in diagnostics
- **Timeout:** Scanner returns empty issues array with error metadata
- **Network failures:** Caught by axios, displayed in banner

### AI Agent Failures
- **LLM timeout:** Falls back to issue description as explanation
- **Invalid JSON:** Parsed with error handling, uses empty object
- **No code in fix:** Triggers heuristic fallback generator
- **Rate limits:** Caught and logged, user sees reduced AI insights

### Frontend Errors
- **404 on scan fetch:** Uses cached data if available
- **Network timeout:** Shows error state with retry button
- **Invalid scan ID:** Empty state with "Back to Dashboard" button

---

## 10. Data Flow Diagram

```
          ┌─────────────┐
          │   Browser   │
          │  Dashboard  │
          └──────┬──────┘
                 │ POST /api/scan { url }
                 ▼
┌─────────────────────────────────┐
│   Express Backend (Port 4000)   │
│  ┌──────────────────────────┐   │
│  │  ScanController.scan()   │   │
│  └────────────┬─────────────┘   │
│               ▼                 │
│  ┌──────────────────────────┐   │
│  │   ScanService.runScan()  │   │
│  └────────────┬─────────────┘   │
│               │                 │
│     ┌─────────┼─────┬────────┐  │
│     ▼         ▼     ▼        ▼  │
│  ┌────┐  ┌─────┐  ┌────┐  ┌────┐|
│  │Axe │  │Pa11y│  │WAVE│  │NVDA│|
│  └─┬──┘  └──┬──┘  └─┬──┘  └┬───┘|
│    │        │       │      │    |
│    └────────┴───────┴──────┘    │
│               │                 │
│               ▼                 │
│    ┌──────────────────────┐     │
│    │  NormalizeService    │     │
│    └──────────┬───────────┘     │
│               ▼                 │
│    ┌──────────────────────┐     │
│    │  CorrelateService    │     │
│    └──────────┬───────────┘     │
│               ▼                 │
│    ┌──────────────────────┐     │
│    │   DetectionAgent     │     │
│    └──────────┬───────────┘     │
│               │                 │
│      ┌────────┼────────┐        │
│      ▼                 ▼        │
│  ┌────────┐      ┌─────────┐    │
│  │Explain │      │   Fix   │    │
│  │ Agent  │      │  Agent  │    │
│  │  (AI)  │      │  (AI)   │    │
│  └────┬───┘      └────┬────┘    │
│       │               │         │
│       └───────┬───────┘         │
│               ▼                 │
│    ┌──────────────────────┐     │
│    │  attachInsights()    │     │
│    └──────────┬───────────┘     │
│               ▼                 │
│    ┌──────────────────────┐     │
│    │   Store in Memory    │     │
│    │  (scanStore Map)     │     │
│    └──────────┬───────────┘     │
│               │                 │
└───────────────┼─────────────────┘
                │
                ▼ JSON Response
        ┌──────────────────┐
        │  Zustand Store   │
        │  (currentScan)   │
        └─────────┬────────┘
                  |  
                  ▼
        ┌──────────────────┐
        │   ScanResult     │
        │   Component      │
        └──────────────────┘
```

---

## 11. Technology Stack Summary

### Frontend
- **Framework:** React 18 + TypeScript
- **Router:** React Router v6
- **State:** Zustand
- **HTTP Client:** Axios
- **Build Tool:** Vite
- **Styling:** CSS custom properties (theme.css)

### Backend
- **Runtime:** Node.js 20+
- **Framework:** Express.js
- **Language:** TypeScript
- **Scanners:**
  - Playwright + axe-core
  - Pa11y CLI
  - WAVE API (REST)
- **AI/LLM:** LangChain + Groq (Mixtral)
- **Storage:** In-memory Map (temporary)

### Development
- **Package Manager:** npm workspaces (monorepo)
- **TypeScript:** v5.7
- **Watch Mode:** tsx (backend), Vite HMR (frontend)

---

## 12. Performance Characteristics

### Typical Scan Times
- **Small page (<10 elements):** 3-6 seconds
- **Medium page (10-50 elements):** 6-12 seconds
- **Large page (50+ elements):** 12-25 seconds

### Bottlenecks
1. **Axe scanner:** Playwright launch + page load (~2-4s)
2. **AI agents:** LLM API calls (~1-3s per issue)
3. **WAVE API:** External HTTP request (~500ms-2s)

### Optimizations Applied
- Parallel scanner execution
- Batch AI processing (10 explanations, 5 fixes max)
- Early error catching (no cascade failures)
- Heuristic fallbacks (skip AI for obvious fixes)
- Client-side caching (reduce redundant API calls)

---

## 13. Configuration

### Environment Variables

**Backend** (`apps/backend/.env`):
```bash
PORT=4000
GROQ_API_KEY=gsk_...           # Required for AI features
WAVE_API_KEY=...                # Optional, WAVE scanner only
NODE_ENV=development
```

**Frontend** (`apps/frontend/.env`):
```bash
VITE_API_URL=http://localhost:4000
```

### Adjustable Timeouts
- **Scan timeout:** 120 seconds (`SCAN_TIMEOUT_MS`)
- **Pa11y timeout:** 30 seconds
- **Playwright navigation:** 30 seconds (default)
- **Axios requests:** 120 seconds

---

## 14. Extensibility Points

### Add New Scanner
1. Create class extending `BaseScanner` in `apps/backend/src/scanners/`
2. Implement `scan(input: ScanInput): Promise<RawScanResult>`
3. Add to `getScanners()` in `apps/backend/src/scanners/index.ts`
4. Will automatically integrate into pipeline

### Add New AI Agent
1. Create class extending `BaseAgent` in `apps/backend/src/agents/`
2. Implement `run()` method
3. Add to `ScanService` execution pipeline
4. Create corresponding prompt in `apps/backend/src/ai/prompts/`

### Customize Confidence Scoring
- Modify `NormalizeService.getBaseConfidence()`
- Adjust `CorrelateService.calculateConfidence()`
- Update `ScanService.deriveConfidenceScore()`

### Add Export Formats
- Extend `exportScan()` switch statement
- Add cases for `pdf`, `csv`, etc.
- Implement serialization logic

---

## 15. Known Limitations

1. **In-memory storage:** Scans lost on server restart
2. **CSP restrictions:** Axe fails on strict CSP sites (e.g., GitHub)
3. **WAVE requires API key:** Limited free tier
4. **AI rate limits:** Groq free tier has request caps
5. **No authentication:** Open access (dev only)
6. **No pagination:** Large result sets may slow UI
7. **NVDA integration:** Not implemented (placeholder only)

---

## End-to-End Flow Summary

```
User enters URL
      ↓
Frontend POST to /api/scan
      ↓
Backend runs 4 scanners in parallel
      ↓
Normalize raw results to common schema
      ↓
Correlate duplicates, boost confidence
      ↓
AI explains issues (LLM)
      ↓
AI generates fixes (LLM)
      ↓
Heuristic fallback for missing code
      ↓
Blend AI + heuristic confidence scores
      ↓
Store result in memory with unique ID
      ↓
Return JSON to frontend
      ↓
Store in Zustand + navigate to /scan-result/:id
      ↓
Render summary, diagnostics, issue list
      ↓
User clicks issue → See detail + How-to-Fix
      ↓
User exports or shares scan
```

---

**Document Version:** 1.0  
**Last Updated:** December 21, 2025