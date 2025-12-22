# Contributing to InvisiAble

## Code of Conduct
Be respectful, inclusive, and professional.

## Development Setup

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/invisiable.git`
3. Install dependencies: `npm install`
4. Create a branch: `git checkout -b feature/your-feature`

## Coding Standards

## Docker cmd:
# Rebuild both images
docker build -t shazam007/invisiable-backend:latest -f infra/docker/Dockerfile.backend .
docker build -t shazam007/invisiable-frontend:latest -f infra/docker/Dockerfile.frontend .

# Push to Docker Hub
docker push shazam007/invisiable-backend:latest
docker push shazam007/invisiable-frontend:latest

### TypeScript
- Use strict mode
- No `any` types (use `unknown` if needed)
- Prefer interfaces over types for objects
- Use meaningful variable names

### Code Style
- 2 spaces for indentation
- Single quotes for strings
- Semicolons required
- Max line length: 100 characters

### Git Commits
Follow conventional commits:
```
feat: add new scanner
fix: resolve CORS issue
docs: update API documentation
test: add unit tests for scanner
refactor: improve error handling
```

## Testing

### Unit Tests
```bash
cd apps/backend
npm test
```

### Code Coverage
```bash
npm run test:coverage
```

Maintain minimum 80% coverage.

## Pull Request Process

1. Update documentation
2. Add tests for new features
3. Ensure all tests pass
4. Update CHANGELOG.md
5. Request review from maintainers

## Architecture Decisions

### Backend
- Express for REST API
- TypeScript for type safety
- LangChain for AI integration
- Playwright for browser automation

### Frontend
- React 18 with hooks
- Zustand for state management
- Vite for build tooling
- CSS modules for styling

## Project Structure
```
apps/
  backend/          - Node.js API
  frontend/         - React SPA
  ci-bot/          - CI/CD integration
packages/
  agent-core/      - Shared agent logic
  shared-utils/    - Common utilities
```

## Questions?
Open an issue or discussion on GitHub.
