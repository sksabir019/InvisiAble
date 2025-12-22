import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AIProvider = 'openai' | 'groq';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

interface SettingsState {
  aiSettings: AISettings | null;
  isConfigured: boolean;
  showSettingsModal: boolean;
  
  // Actions
  setAISettings: (settings: AISettings) => void;
  clearAISettings: () => void;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  updateBackendConfig: () => Promise<void>;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      aiSettings: null,
      isConfigured: false,
      showSettingsModal: false,

      setAISettings: (settings: AISettings) => {
        set({
          aiSettings: settings,
          isConfigured: true,
          showSettingsModal: false
        });
        // Update backend
        get().updateBackendConfig();
      },

      clearAISettings: () => {
        set({
          aiSettings: null,
          isConfigured: false
        });
      },

      openSettingsModal: () => set({ showSettingsModal: true }),
      
      closeSettingsModal: () => set({ showSettingsModal: false }),

      updateBackendConfig: async () => {
        const { aiSettings } = get();
        if (!aiSettings) return;

        try {
          const response = await fetch('http://localhost:4000/api/settings/ai', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(aiSettings),
          });

          if (!response.ok) {
            throw new Error('Failed to update backend configuration');
          }
        } catch (error) {
          console.error('Failed to send AI settings to backend:', error);
          // Don't throw - frontend can still work, AI just won't be available
        }
      },
    }),
    {
      name: 'invisiable-settings',
      partialize: (state) => ({
        aiSettings: state.aiSettings,
        isConfigured: state.isConfigured,
      }),
    }
  )
);
