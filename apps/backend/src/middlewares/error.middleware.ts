import { Request, Response, NextFunction } from 'express';
import { logger } from '../configs/logger';
import { env } from '../configs/env';

interface AppError extends Error {
  status?: number;
  code?: string;
}

export function errorMiddleware(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  // Log error with context
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    status: err.status
  });

  const isDevelopment = env.NODE_ENV === 'development';
  const statusCode = err.status || 500;

  // Sanitize error message for production
  const errorMessage = statusCode === 500 && !isDevelopment
    ? 'Internal Server Error'
    : err.message || 'An unexpected error occurred';

  res.status(statusCode).json({
    success: false,
    error: errorMessage,
    code: err.code,
    ...(isDevelopment && { stack: err.stack }),
    timestamp: new Date().toISOString()
  });
}
