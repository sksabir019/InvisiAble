import { useState, useCallback } from 'react';
import { useScanStore } from '../store/scan.store';
import { ScanRequest } from '../types/scan.types';

export const useScan = () => {
  const {
    currentScan,
    scans,
    isLoading,
    error,
    startScan: startScanAction,
    getScanById,
    getAllScans,
    clearError,
    reset,
  } = useScanStore();

  const [localLoading, setLocalLoading] = useState(false);

  const startScan = useCallback(
    async (url: string, options?: ScanRequest['options']) => {
      setLocalLoading(true);
      try {
        const result = await startScanAction({ url, options });
        return result;
      } finally {
        setLocalLoading(false);
      }
    },
    [startScanAction]
  );

  const retryLastScan = useCallback(() => {
    if (currentScan?.url) {
      return startScan(currentScan.url);
    }
  }, [currentScan?.url, startScan]);

  return {
    // State
    currentScan,
    scans: scans || [],
    isLoading: isLoading || localLoading,
    error,

    // Actions
    startScan,
    getScanById,
    getAllScans,
    retryLastScan,
    clearError,
    reset,

    // Computed
    hasScans: (scans || []).length > 0,
    totalIssues: currentScan?.summary?.totalIssues || 0,
  };
};

export default useScan;

