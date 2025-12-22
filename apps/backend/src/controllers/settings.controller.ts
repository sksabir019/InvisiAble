import { Request, Response, NextFunction } from 'express';
import { logger } from '../configs/logger';

// In-memory storage for runtime configuration
let runtimeConfig: {
  provider?: 'openai' | 'groq';
  apiKey?: string;
  model?: string;
} = {};

export class SettingsController {
  static async updateAISettings(req: Request, res: Response, next: NextFunction) {
    try {
      const { provider, apiKey, model } = req.body;

      // Validation
      if (!provider || !['openai', 'groq'].includes(provider)) {
        return res.status(400).json({
          error: 'Invalid provider. Must be "openai" or "groq"'
        });
      }

      if (!apiKey || typeof apiKey !== 'string') {
        return res.status(400).json({
          error: 'API key is required'
        });
      }

      // Basic format validation
      if (provider === 'openai' && !apiKey.startsWith('sk-')) {
        logger.warn('OpenAI API key does not start with "sk-"');
      }

      if (provider === 'groq' && !apiKey.startsWith('gsk_')) {
        logger.warn('Groq API key does not start with "gsk_"');
      }

      // Store configuration
      runtimeConfig = {
        provider,
        apiKey,
        model: model || undefined
      };

      logger.info(`AI configuration updated: provider=${provider}, model=${model || 'default'}`);

      return res.json({
        success: true,
        message: 'AI configuration updated successfully',
        provider,
        model: model || undefined
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getAISettings(_req: Request, res: Response, next: NextFunction) {
    try {
      const hasConfig = Boolean(runtimeConfig.provider && runtimeConfig.apiKey);
      
      res.json({
        configured: hasConfig,
        provider: runtimeConfig.provider || null,
        model: runtimeConfig.model || null
        // Never return the actual API key
      });
    } catch (error) {
      next(error);
    }
  }

  static getRuntimeConfig() {
    return runtimeConfig;
  }

  static clearRuntimeConfig() {
    runtimeConfig = {};
  }
}
