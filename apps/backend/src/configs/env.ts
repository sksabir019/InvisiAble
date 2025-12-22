import dotenv from 'dotenv';
import path from 'node:path';

// Load .env from workspace root 
// Try multiple paths to find the .env file
const possiblePaths = [
  path.resolve(process.cwd(), '.env'),                    // When running from root
  path.resolve(process.cwd(), '../../.env'),              // When running from apps/backend
  path.resolve(__dirname, '../../../.env'),               // When running compiled code
];

for (const envPath of possiblePaths) {
  const result = dotenv.config({ path: envPath });
  if (!result.error) {
    break;
  }
}

export const env = {
  PORT: process.env.PORT || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Database
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: Number.parseInt(process.env.DB_PORT || '5432', 10),
  DB_NAME: process.env.DB_NAME || 'invisiable',
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
  
  // AI Configuration
  AI_PROVIDER: (process.env.AI_PROVIDER || 'openai') as 'openai' | 'groq',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  GROQ_API_KEY: process.env.GROQ_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || '', // Will use defaults if not set
  
  // External APIs
  WAVE_API_KEY: process.env.WAVE_API_KEY || '',
  
  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  
  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

export function validateEnv() {
  const provider = env.AI_PROVIDER;
  const requiredKey = provider === 'groq' ? 'GROQ_API_KEY' : 'OPENAI_API_KEY';
  
  if (env[requiredKey]) {
    console.log(`✅ Using ${provider.toUpperCase()} AI provider`);
  } else {
    console.warn(`⚠️  Missing ${provider.toUpperCase()} API key: ${requiredKey}`);
    console.warn('AI features (explanations and fixes) will not work correctly.');
    console.warn(`Get your API key from: ${provider === 'groq' ? 'https://console.groq.com' : 'https://platform.openai.com/api-keys'}`);
  }
}

