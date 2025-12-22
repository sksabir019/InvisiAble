import { create } from 'zustand';
import { ScanResult, ScanRequest } from '../types/scan.types';
import { scanService } from '../services/scan.service';

interface ScanStore {
  // State
  currentScan: ScanResult | null;
  scans: ScanResult[];
  isLoading: boolean;
  error: string | null;

  // Actions
  startScan: (request: ScanRequest) => Promise<ScanResult>;
  getScanById: (scanId: string) => Promise<void>;
  getAllScans: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

export const useScanStore = create<ScanStore>((set, get) => ({
  // Initial state
  currentScan: null,
  scans: [],
  isLoading: false,
  error: null,

  // Actions
  startScan: async (request: ScanRequest) => {
    set({ isLoading: true, error: null });
    try {
      const result = await scanService.startScan(request);
      set({ 
        currentScan: result, 
        isLoading: false,
        scans: [result, ...get().scans]
      });
      return result;
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || error.message || 'Scan failed', 
        isLoading: false 
      });
      throw error;
    }
  },

  getScanById: async (scanId: string) => {
    const localScan = get().scans.find(scan => scan.id === scanId) || null;
    if (localScan) {
      set({ currentScan: localScan });
    }

    set({ isLoading: true, error: null });
    try {
      const result = await scanService.getScanById(scanId);
      set({ currentScan: result, isLoading: false });
    } catch (error: any) {
      const status = error.response?.status;
      const message = error.response?.data?.message || error.message || 'Failed to fetch scan';

      if (status === 404 && localScan) {
        // Backend no longer has this scan (likely after restart) but we still
        // have a cached copy, so keep showing it instead of an error state.
        set({ isLoading: false, error: null, currentScan: localScan });
        return;
      }

      set({ error: message, isLoading: false });
      throw error;
    }
  },

  getAllScans: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await scanService.getAllScans();
      const scans = Array.isArray(result) ? result : (result?.scans || []);
      set({ scans, isLoading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || error.message || 'Failed to fetch scans', 
        isLoading: false,
        scans: [] // Ensure scans is always an array
      });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set({ 
    currentScan: null, 
    scans: [], 
    isLoading: false, 
    error: null 
  }),
}));

export default useScanStore;

