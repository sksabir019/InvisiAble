# 🚀 Quick Start Guide - InvisiAble

## Screenshots

### AI Configuration UI
![AI Configuration UI](images/01-configUI.png)

### Dashboard - Start New Scan
![Dashboard](images/02-Dashboard.png)

### Dashboard - Recent Scans
![Dashboard with Recent Scans](images/03-Dashboard1.png)

### Scan Results Overview
![Scan Results Overview](images/04-Dashboard2.png)

### Issues List
![Issues List](images/05-IssuesList.png)

### Issue Details - Part 1
![Issue Details 1](images/06-Details1.png)

### Issue Details - Part 2
![Issue Details 2](images/07-Details2.png)

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js v18+ installed
- ✅ npm or yarn package manager
- ✅ OpenAI API key (required for AI features)
- ✅ WAVE API key (optional, for WAVE scanner)

## 🧩 Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **AI**: LangChain + OpenAI
- **Testing Tools**: 
  - Axe-core
  - Pa11y
  - Playwright
  - Lighthouse
  - Chrome Launcher

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Routing**: React Router v6
- **State Management**: Zustand
- **HTTP Client**: Axios
- **Build Tool**: Vite
- **Styling**: Modern CSS with CSS Variables


## Run using Docker:
```bash
# START
docker-compose -f infra/docker/docker-compose.yml up -d

# STOP
docker-compose -f infra/docker/docker-compose.yml down
```

## Installation Steps

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd apps/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Create .env file in root directory
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
# REQUIRED: OpenAI API Key for AI features
OPENAI_API_KEY=sk-your-openai-key-here

# OPTIONAL: WAVE API Key
WAVE_API_KEY=your-wave-key-here

# Server Configuration (defaults are fine for local dev)
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# Frontend Configuration
VITE_API_URL=http://localhost:4000
```

### 3. Start Development Servers
```bash
from the root dir, run this cmd: npm run dev
```

**Terminal 1 - Backend:**
```bash
cd apps/backend
npm run dev
```

You should see:
```
🚀 InvisiAble backend running on port 4000
📊 Environment: development
🔗 CORS enabled for: http://localhost:5173
```

**Terminal 2 - Frontend:**
```bash
cd apps/frontend
npm run dev
```

You should see:
```
  VITE v6.0.5  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 4. Open Browser

Navigate to: **http://localhost:5173**

## First Scan

1. **Enter a URL** (e.g., `https://www.google.com`)
2. **Click "Start Scan"**
3. **Wait** for the scan to complete (may take 30-60 seconds)
4. **Explore Results**:
   - View summary statistics
   - Click on issues for detailed information
   - See AI-generated explanations
   - View suggested fixes

## Troubleshooting

### "Cannot find module" errors

**Solution:** Run `npm install` in the appropriate directory:
```bash
# For backend errors
cd apps/backend && npm install

# For frontend errors
cd apps/frontend && npm install
```

### OpenAI API errors

**Problem:** `Error: OPENAI_API_KEY is not set`

**Solution:** 
1. Get your API key from https://platform.openai.com/api-keys
2. Add it to `.env` file
3. Restart the backend server

### Port already in use

**Problem:** `Error: listen EADDRINUSE: address already in use :::4000`

**Solution:** Either:
- Kill the process using the port: `lsof -ti:4000 | xargs kill -9`
- Change the port in `.env`: `PORT=4001`

### CORS errors

**Problem:** Browser console shows CORS errors

**Solution:** 
1. Ensure backend is running on port 4000
2. Check CORS_ORIGIN in `.env` matches frontend URL
3. Restart backend server

### Playwright installation

**Problem:** `browserType.launch: Executable doesn't exist`

**Solution:**
```bash
cd apps/backend
npx playwright install chromium
```

## Development Workflow

### Backend Development

```bash
cd apps/backend

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint

# Run tests (when added)
npm test
```

### Frontend Development

```bash
cd apps/frontend

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

## API Testing

### Using curl

```bash
# Test health endpoint
curl http://localhost:4000/api/health

# Start a scan
curl -X POST http://localhost:4000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

### Using Postman

Import this collection:

```json
{
  "info": { "name": "InvisiAble API" },
  "item": [
    {
      "name": "Start Scan",
      "request": {
        "method": "POST",
        "url": "http://localhost:4000/api/scan",
        "body": {
          "mode": "raw",
          "raw": "{\"url\": \"https://example.com\"}"
        }
      }
    }
  ]
}
```

## Next Steps

Once you have the app running:

1. **Explore the UI** - Scan different websites
2. **Review the Code** - Check out the implementation
3. **Customize** - Modify colors, add features
4. **Add Tests** - Write unit and integration tests
5. **Deploy** - Set up production environment

## Getting Help

- 📖 See [README.md](README.md) for full documentation
- 📋 Check [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for architecture details
- 🐛 Report issues on GitHub
- 💬 Ask questions in Discussions

## Common Development Tasks

### Adding a new scanner

1. Create new file in `apps/backend/src/scanners/`
2. Extend `BaseScanner` class
3. Implement `scan()` method
4. Add to `getScanners()` in `scanners/index.ts`

### Adding a new component

1. Create new file in `apps/frontend/src/components/`
2. Import and use in pages or other components
3. Add styles to `theme.css` if needed

### Modifying AI prompts

Edit files in `apps/backend/src/ai/prompts/`:
- `explanation.prompt.ts` - For issue explanations
- `fix.prompt.ts` - For fix recommendations

---

**Happy Coding! 🎉**

Need help? The code is well-documented and follows industry best practices.
