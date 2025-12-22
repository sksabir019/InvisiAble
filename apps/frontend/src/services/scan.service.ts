import api from './api';
import { ScanRequest, ScanResult } from '../types/scan.types';

export const scanService = {
  /**
   * Start a new accessibility scan
   */
  async startScan(request: ScanRequest): Promise<ScanResult> {
    const response = await api.post<ScanResult>('/api/scan', request);
    return response.data;
  },

  /**
   * Get scan result by ID
   */
  async getScanById(scanId: string): Promise<ScanResult> {
    const response = await api.get<ScanResult>(`/api/scan/${scanId}`);
    return response.data;
  },

  /**
   * Get all scans (with pagination)
   */
  async getAllScans(page = 1, limit = 10): Promise<{ scans: ScanResult[]; total: number }> {
    const response = await api.get('/api/scan', {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Delete a scan
   */
  async deleteScan(scanId: string): Promise<void> {
    await api.delete(`/api/scan/${scanId}`);
  },

  /**
   * Export scan report
   */
  async exportScan(scanId: string, format: 'json' | 'pdf' | 'csv'): Promise<Blob> {
    const response = await api.get(`/api/scan/${scanId}/export`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },
};

export default scanService;

