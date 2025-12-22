# AI Configuration Feature

## Overview

InvisiAble now supports dynamic AI configuration through the UI. Users can configure their AI provider (OpenAI or Groq) without needing to set environment variables.

## Features

### First-Time Setup Flow
1. **Welcome Screen**: On first launch, users see a welcome message
2. **Settings Modal**: Automatically opens to configure AI settings
3. **Provider Selection**: Choose between:
   - **Groq** (Recommended) - Fast, free tier available
   - **OpenAI** - GPT-4 for high-quality responses
4. **API Key Input**: Secure password-masked input with validation
5. **Model Override**: Optional custom model selection

### Settings Management
- **Access**: Click "⚙️ AI Settings" button in Dashboard header
- **Update**: Change provider or API key anytime
- **Persistence**: Settings stored in browser localStorage
- **Privacy**: API keys never logged or transmitted to external services

## User Flow

```
First Launch
    ↓
Welcome Screen (if not configured)
    ↓
Settings Modal Opens
    ↓
User Selects Provider (Groq/OpenAI)
    ↓
User Enters API Key
    ↓
[Optional] User Enters Custom Model
    ↓
Click "Save & Continue"
    ↓
Settings Stored Locally
    ↓
Settings Sent to Backend
    ↓
Dashboard Unlocked (URL scan available)
```

## Technical Implementation

### Frontend Components

#### SettingsStore (`src/store/settings.store.ts`)
- Zustand store with persistence middleware
- Stores: `aiSettings`, `isConfigured`, `showSettingsModal`
- Actions: `setAISettings`, `clearAISettings`, `openSettingsModal`, `closeSettingsModal`, `updateBackendConfig`
- Persists to localStorage under key `invisiable-settings`

#### SettingsModal (`src/components/SettingsModal.tsx`)
- Form inputs for provider, API key, and model
- Validation:
  - OpenAI keys must start with `sk-`
  - Groq keys must start with `gsk_`
- Links to provider documentation
- Privacy notice
- Cannot close modal until configured (first time)

#### Dashboard Updates
- Shows SettingsModal component
- Conditional rendering:
  - **Not configured**: Welcome card with setup button
  - **Configured**: Normal scan form + recent scans
- Settings button in header (visible after configuration)
- Auto-opens modal on first launch

### Backend Implementation

#### SettingsController (`src/controllers/settings.controller.ts`)
- `POST /api/settings/ai`: Update AI configuration
- `GET /api/settings/ai`: Check configuration status
- In-memory storage: `runtimeConfig` object
- Validation for provider and API key format

#### Dynamic LLM (`src/ai/llm.ts`)
- Checks runtime config first (from UI)
- Falls back to environment variables
- Throws error if no API key configured
- Supports both OpenAI and Groq with custom models

#### Routes
- Registered in `app.ts` as `/api/settings`
- No authentication required (can add later)

## API Endpoints

### POST /api/settings/ai
Update AI provider configuration.

**Request Body:**
```json
{
  "provider": "groq",
  "apiKey": "gsk_...",
  "model": "llama-3.3-70b-versatile"
}
```

**Response:**
```json
{
  "success": true,
  "message": "AI configuration updated successfully",
  "provider": "groq",
  "model": "llama-3.3-70b-versatile"
}
```

### GET /api/settings/ai
Check if AI is configured.

**Response:**
```json
{
  "configured": true,
  "provider": "groq",
  "model": "llama-3.3-70b-versatile"
}
```

## Configuration Priority

1. **Runtime Config** (from UI settings) - Highest priority
2. **Environment Variables** - Fallback
3. **Error** - Throws if neither configured

## Getting API Keys

### Groq (Recommended)
- URL: https://console.groq.com/keys
- Free tier available
- Fast inference (Llama models)
- Generous rate limits

### OpenAI
- URL: https://platform.openai.com/api-keys
- Paid service (usage-based)
- High-quality responses (GPT-4)
- Requires billing setup

## Security Considerations

1. **Local Storage**: API keys stored in browser localStorage
2. **HTTPS Required**: Production should use HTTPS to encrypt transmission
3. **No Backend Persistence**: Keys not saved to database (in-memory only)
4. **Server Restart**: Configuration lost on backend restart (needs reconfiguration)
5. **Consider**: Encrypting localStorage values in production

## Future Enhancements

- [ ] Encrypted local storage
- [ ] Backend persistence (database)
- [ ] User accounts with API key management
- [ ] Multiple AI provider support per user
- [ ] API key validation test before saving
- [ ] Rate limit monitoring and warnings
- [ ] Cost tracking for OpenAI usage

## Environment Variables (Still Supported)

You can still use environment variables instead of UI configuration:

```bash
# Backend .env
AI_PROVIDER=groq          # or openai
GROQ_API_KEY=gsk_...      # if using Groq
OPENAI_API_KEY=sk-...     # if using OpenAI
AI_MODEL=llama-3.3-70b-versatile  # optional
```

**Note**: UI configuration takes precedence over environment variables.

## Troubleshooting

### "No API key configured" Error
- Check Settings modal is accessible
- Verify API key format (sk- for OpenAI, gsk_ for Groq)
- Check browser console for localStorage access errors

### Configuration Lost After Browser Reload
- Clear browser cache and reconfigure
- Check localStorage quota (Settings → Developer Tools → Application → Storage)

### Backend Not Receiving Configuration
- Check CORS settings allow `http://localhost:5173`
- Verify backend is running on port 4000
- Check network tab for failed POST requests

### AI Features Not Working
- Confirm provider API key is valid
- Check backend logs for rate limit errors
- Verify model name is correct for provider

## Migration Guide

If you were using environment variables:

1. **No action required** - App still works with env vars
2. **Optional**: Configure via UI to override env vars
3. **Recommended**: Use UI for development, env vars for production

## Deployment Considerations

### Development
- Use UI configuration for flexibility
- Different team members can use their own keys

### Production
- Set environment variables in deployment config
- Consider adding authentication before exposing settings API
- Use secrets management (AWS Secrets Manager, Vault)
- Implement rate limiting on settings endpoints

---

**Version**: 1.0.0  
**Last Updated**: December 22, 2025
