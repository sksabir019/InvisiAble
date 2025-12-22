# InvisiAble Frontend

React-based frontend for the InvisiAble accessibility scanner.

## Features

- Clean, modern UI with dark mode support
- Real-time scan progress tracking
- Visual severity breakdown
- Detailed issue exploration
- Export functionality

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (optional):
   ```bash
   # Create .env.local
   VITE_API_URL=http://localhost:4000
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

## Development

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

## Tech Stack

- React 18
- TypeScript
- Vite
- React Router
- Zustand (state management)
- Axios (HTTP client)
