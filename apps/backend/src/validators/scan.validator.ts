import { Request, Response, NextFunction } from 'express';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const MAX_URL_LENGTH = 2048;

export function validateScan(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { url } = req.body;

  // Check if URL exists
  if (!url) {
    res.status(400).json({ 
      success: false,
      error: 'URL is required',
      field: 'url'
    });
    return;
  }

  // Check URL type
  if (typeof url !== 'string') {
    res.status(400).json({ 
      success: false,
      error: 'URL must be a string',
      field: 'url'
    });
    return;
  }

  // Check URL length
  if (url.length > MAX_URL_LENGTH) {
    res.status(400).json({ 
      success: false,
      error: `URL exceeds maximum length of ${MAX_URL_LENGTH} characters`,
      field: 'url'
    });
    return;
  }

  // Validate URL format
  try {
    const parsedUrl = new URL(url);

    // Check protocol
    if (!ALLOWED_PROTOCOLS.has(parsedUrl.protocol)) {
      res.status(400).json({ 
        success: false,
        error: 'URL must use HTTP or HTTPS protocol',
        field: 'url'
      });
      return;
    }

    // Prevent localhost/private IP scanning in production
    const hostname = parsedUrl.hostname.toLowerCase();
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    if (!isDevelopment && (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.'))) {
      res.status(400).json({ 
        success: false,
        error: 'Cannot scan internal/private URLs',
        field: 'url'
      });
      return;
    }

    next();
  } catch {
    res.status(400).json({ 
      success: false,
      error: 'Invalid URL format',
      field: 'url'
    });
  }
}
