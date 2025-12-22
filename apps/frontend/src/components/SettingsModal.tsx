import React, { useState } from 'react';
import { AIProvider, AISettings, useSettings } from '../store/settings.store';

export const SettingsModal: React.FC = () => {
  const { showSettingsModal, closeSettingsModal, setAISettings, aiSettings } = useSettings();
  const [provider, setProvider] = useState<AIProvider>(aiSettings?.provider || 'groq');
  const [apiKey, setApiKey] = useState(aiSettings?.apiKey || '');
  const [model, setModel] = useState(aiSettings?.model || '');
  const [error, setError] = useState('');

  if (!showSettingsModal) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!apiKey.trim()) {
      setError('API key is required');
      return;
    }

    // Basic validation for API key format
    if (provider === 'openai' && !apiKey.startsWith('sk-')) {
      setError('OpenAI API keys typically start with "sk-"');
      return;
    }

    if (provider === 'groq' && !apiKey.startsWith('gsk_')) {
      setError('Groq API keys typically start with "gsk_"');
      return;
    }

    const settings: AISettings = {
      provider,
      apiKey: apiKey.trim(),
      model: model.trim() || undefined
    };

    setAISettings(settings);
  };

  const handleClose = () => {
    // Only allow closing if already configured
    if (aiSettings) {
      closeSettingsModal();
    }
  };

  const defaultModels = {
    openai: 'gpt-4o-mini',
    groq: 'llama-3.3-70b-versatile'
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>⚙️ AI Configuration</h2>
            <p className="modal-subtitle">
              Configure your AI provider to enable smart explanations and fix recommendations
            </p>
          </div>
          {aiSettings && (
            <button
              type="button"
              className="modal-close"
              onClick={handleClose}
              aria-label="Close"
            >
              ✕
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-group">
            <label htmlFor="provider" className="form-label">
              AI Provider *
            </label>
            <select
              id="provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value as AIProvider)}
              className="form-select"
            >
              <option value="groq">Groq (Recommended - Fast & Free)</option>
              <option value="openai">OpenAI (GPT-4)</option>
            </select>
            <p className="form-hint">
              {provider === 'groq' 
                ? '🚀 Groq offers fast inference with generous free tier'
                : '💡 OpenAI provides high-quality responses with GPT-4'
              }
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="apiKey" className="form-label">
              API Key *
            </label>
            <input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'groq' ? 'gsk_...' : 'sk-...'}
              className="form-input"
              required
            />
            <p className="form-hint">
              {provider === 'groq' ? (
                <>
                  Get your free API key from{' '}
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="form-link"
                  >
                    console.groq.com/keys
                  </a>
                </>
              ) : (
                <>
                  Get your API key from{' '}
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="form-link"
                  >
                    platform.openai.com/api-keys
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="model" className="form-label">
              Model (Optional)
            </label>
            <input
              id="model"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={`Default: ${defaultModels[provider]}`}
              className="form-input"
            />
            <p className="form-hint">
              Leave empty to use the default model. Advanced users can specify custom models.
            </p>
          </div>

          {error && (
            <div className="form-error">
              ⚠️ {error}
            </div>
          )}

          <div className="form-actions">
            {aiSettings && (
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary">
              {aiSettings ? 'Update Configuration' : 'Save & Continue'}
            </button>
          </div>

          <div className="form-footer">
            <p className="privacy-notice">
              🔒 Your API key is stored locally in your browser and sent directly to the backend.
              We never store or share your API keys.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
