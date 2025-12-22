import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ScanForm } from '../components/ScanForm';
import { SettingsModal } from '../components/SettingsModal';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { useScan } from '../hooks/useScan';
import { useSettings } from '../store/settings.store';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { scans, isLoading, error, startScan, getAllScans, clearError } = useScan();
  const { isConfigured, openSettingsModal, updateBackendConfig } = useSettings();

  useEffect(() => {
    // Show settings modal if not configured
    if (!isConfigured) {
      openSettingsModal();
    } else {
      // Send configuration to backend on mount
      updateBackendConfig();
    }
  }, [isConfigured, openSettingsModal, updateBackendConfig]);

  useEffect(() => {
    // Only reload scans if we're not preserving state from a navigation
    const shouldPreserve = location.state?.preserveScan;
    if (!shouldPreserve && isConfigured) {
      getAllScans().catch(err => {
        console.error('Failed to load scans:', err);
      });
    }
  }, [getAllScans, location.state, isConfigured]);

  const handleScanSubmit = async (url: string) => {
    try {
      const scan = await startScan(url);
      // Navigate with the scan ID if available
      if (scan?.id) {
        navigate(`/scan-result/${scan.id}`);
      } else {
        navigate('/scan-result');
      }
    } catch (err) {
      // Error is handled by the store and displayed in ErrorState
      console.error('Scan failed:', err);
    }
  };

  return (
    <div className="dashboard">
      <SettingsModal />
      
      <header className="dashboard-header">
        <div className="header-content">
          <h1>🔍 InvisiAble</h1>
          <p className="subtitle">AI-Powered Accessibility Scanner</p>
        </div>
        {isConfigured && (
          <button
            type="button"
            className="btn btn-secondary btn-settings"
            onClick={openSettingsModal}
            title="AI Settings"
          >
            ⚙️ AI Settings
          </button>
        )}
      </header>

      <main className="dashboard-main">
        {!isConfigured ? (
          <section className="welcome-section">
            <div className="card welcome-card">
              <h2>👋 Welcome to InvisiAble</h2>
              <p>
                Get started by configuring your AI provider. This enables smart
                accessibility explanations and AI-powered fix recommendations.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-large"
                onClick={openSettingsModal}
              >
                🚀 Configure AI Settings
              </button>
            </div>
          </section>
        ) : (
          <>
            <section className="scan-section">
              <div className="card">
                <h2>Start New Scan</h2>
                <p className="section-description">
                  Enter a URL to scan for accessibility issues using multiple tools
                  (Axe, WAVE, Pa11y, Lighthouse, NVDA)
                </p>
                <ScanForm onSubmit={handleScanSubmit} isLoading={isLoading} />
              </div>

              {error && (
                <ErrorState error={error} onRetry={clearError} />
              )}
            </section>

            <section className="recent-scans">
              <h2>Recent Scans</h2>
              {isLoading && scans.length === 0 && (
                <LoadingState message="Loading scans..." />
              )}
              {!isLoading && scans.length === 0 && (
                <div className="empty-state">
                  <p>No scans yet. Start your first scan above!</p>
                </div>
              )}
              {scans.length > 0 && (
            <div className="scans-grid">
              {scans.slice(0, 6).map((scan) => (
                <button
                  key={scan.id}
                  className="scan-card"
                  onClick={() => navigate(`/scan-result/${scan.id}`)}
                  type="button"
                >
                  <div className="scan-card-top">
                    <div className="scan-card-header">
                      <span className={`status-badge status-${scan.status}`}>
                        {scan.status}
                      </span>
                      <span className="scan-date">
                        {new Date(scan.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="scan-stats-row">
                      <div className="scan-stats">
                        <span className="stat">
                          🔴 {scan.summary.critical}
                        </span>
                        <span className="stat">
                          🟠 {scan.summary.serious}
                        </span>
                        <span className="stat">
                          🟡 {scan.summary.moderate}
                        </span>
                        <span className="stat">
                          🔵 {scan.summary.minor}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="scan-url-container">
                    <p className="scan-url">{scan.url}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
            </section>
          </>
        )}
      </main>

      <footer className="dashboard-footer">
        <p>
          Developed by <a href="https://www.linkedin.com/in/sabir019" target="_blank" rel="noopener noreferrer">Sabir</a>
        </p>
      </footer>
    </div>
  );
};

