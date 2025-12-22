import { ChatOpenAI } from '@langchain/openai';
import { ChatGroq } from '@langchain/groq';
import { env } from '../configs/env';
import { SettingsController } from '../controllers/settings.controller';

export function getLLM() {
  // First check for runtime configuration (from UI)
  const runtimeConfig = SettingsController.getRuntimeConfig();
  
  const provider = runtimeConfig.provider || env.AI_PROVIDER;
  const apiKey = provider === 'groq' 
    ? (runtimeConfig.apiKey || env.GROQ_API_KEY)
    : (runtimeConfig.apiKey || env.OPENAI_API_KEY);
  const model = runtimeConfig.model || env.AI_MODEL;

  if (!apiKey) {
    throw new Error(
      `No API key configured for ${provider}. ` +
      `Please configure via UI or set ${provider === 'groq' ? 'GROQ_API_KEY' : 'OPENAI_API_KEY'} environment variable.`
    );
  }

  if (provider === 'groq') {
    return new ChatGroq({
      apiKey,
      model: model || 'llama-3.3-70b-versatile',
      temperature: 0,
      maxTokens: 600,
    });
  }

  // Default to OpenAI
  return new ChatOpenAI({
    apiKey,
    model: model || 'gpt-4o-mini',
    temperature: 0,
    maxTokens: 600,
  });
}
