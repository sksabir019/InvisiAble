# API Documentation

## Base URL
```
Development: http://localhost:4000
Production: https://api.invisiable.com
```

## Authentication
Currently, the API is open. In production, implement JWT authentication.

## Endpoints

### Health Check
```http
GET /health
```

**Response** (200 OK)
```json
{
  "status": "ok",
  "timestamp": "2025-12-21T10:30:00.000Z",
  "uptime": 12345.67,
  "environment": "production"
}
```

### Scan Website

```http
POST /api/scan
Content-Type: application/json

{
  "url": "https://example.com"
}
```

**Validation Rules:**
- URL is required
- Must be valid HTTP/HTTPS URL
- Maximum length: 2048 characters
- Private IPs blocked in production

**Response** (200 OK)
```json
{
  "success": true,
  "summary": {
    "total": 15,
    "critical": 3,
    "serious": 5,
    "moderate": 4,
    "minor": 3
  },
  "issues": [...],
  "explanations": [...],
  "fixes": [...],
  "url": "https://example.com",
  "timestamp": "2025-12-21T10:30:00.000Z"
}
```

**Error Responses**

400 Bad Request
```json
{
  "success": false,
  "error": "URL is required",
  "field": "url",
  "timestamp": "2025-12-21T10:30:00.000Z"
}
```

408 Request Timeout
```json
{
  "success": false,
  "error": "Scan timeout exceeded",
  "timestamp": "2025-12-21T10:30:00.000Z"
}
```

500 Internal Server Error
```json
{
  "success": false,
  "error": "Internal Server Error",
  "timestamp": "2025-12-21T10:30:00.000Z"
}
```

## Rate Limiting
Recommended: 100 requests per hour per IP

## Timeouts
- Scan timeout: 120 seconds
- HTTP timeout: 30 seconds

## Request Limits
- Maximum request body size: 10MB
- Maximum URL length: 2048 characters

## Security Headers
All responses include:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000`

## CORS
Allowed origins configured via `CORS_ORIGIN` environment variable.
