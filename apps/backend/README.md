# InvisiAble Backend

Backend API for the InvisiAble accessibility scanner.

## Features

- Multi-tool scanning (Axe, WAVE, Pa11y, Lighthouse, NVDA)
- AI-powered issue analysis and fix recommendations
- RESTful API for frontend integration
- Configurable AI providers (OpenAI, Groq)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables in `.env` (see `.env.example`)

3. Start development server:
   ```bash
   npm run dev
   ```

## API Endpoints

- `POST /api/scan` - Run accessibility scan
- `GET /api/scan` - Get all scans
- `GET /api/scan/:scanId` - Get scan by ID
- `DELETE /api/scan/:scanId` - Delete scan
- `GET /api/scan/:scanId/export` - Export scan results
- `GET /health` - Health check

## Development

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Compile TypeScript
npm run start    # Run compiled code
npm run test     # Run tests
npm run lint     # Run ESLint
```

## Architecture

- `agents/` - AI agents for detection, explanation, and fix recommendations
- `ai/` - LangChain integration and prompts
- `scanners/` - Scanner implementations
- `services/` - Business logic
- `controllers/` - Request handlers
- `routes/` - API routes
- `middlewares/` - Express middlewares
