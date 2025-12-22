import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ScanSummary } from '../components/ScanSummary';
import { IssueList } from '../components/IssueList';
import { IssueDetail } from '../components/IssueDetail';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { useScan } from '../hooks/useScan';
import { Issue } from '../types/scan.types';
import { scanService } from '../services/scan.service';

export const ScanResult: React.FC = () => {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const { currentScan, isLoading, error, getScanById } = useScan();
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    if (scanId) {
      getScanById(scanId);
    }
  }, [scanId]);

  useEffect(() => {
    if (!actionMessage) return;
    const timer = window.setTimeout(() => setActionMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [actionMessage]);

  const handleBack = () => {
    navigate('/', { state: { preserveScan: true } });
  };

  const handleIssueClick = (issue: Issue) => {
    setSelectedIssue(issue);
  };

  const handleCloseDetail = () => {
    setSelectedIssue(null);
  };

  const handleExport = async () => {
    if (!currentScan || isExporting) {
      return;
    }

    setIsExporting(true);
    try {
      const blob = await scanService.exportScan(currentScan.id, 'json');
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `scan-${currentScan.id}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);
      setActionMessage('Export ready. Check your downloads.');
    } catch (err) {
      console.error('Export failed', err);
      setActionMessage('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!currentScan || isSharing) {
      return;
    }

    const shareUrl = `${window.location.origin}/scan-result/${currentScan.id}`;
    setIsSharing(true);

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'InvisiAble Accessibility Scan',
          text: `Accessibility findings for ${currentScan.url}`,
          url: shareUrl,
        });
        setActionMessage('Share dialog opened.');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setActionMessage('Link copied to clipboard.');
      } else {
        setActionMessage(`Share link: ${shareUrl}`);
      }
    } catch (err) {
      console.error('Share failed', err);
      setActionMessage('Unable to share this scan.');
    } finally {
      setIsSharing(false);
    }
  };

  if (isLoading && !currentScan) {
    return (
      <div className="scan-result">
        <LoadingState message="Loading scan results..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="scan-result">
        <ErrorState error={error} onRetry={handleBack} />
      </div>
    );
  }

  if (!currentScan) {
    return (
      <div className="scan-result">
        <div className="empty-state">
          <p>No scan data available</p>
          <button onClick={handleBack} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="scan-result">
      <header className="result-header">
        <button onClick={handleBack} className="back-button">
          ← Back to Dashboard
        </button>
        <div className="header-actions">
          <button
            className="btn-secondary"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? 'Preparing…' : 'Export Report'}
          </button>
          <button
            className="btn-secondary"
            onClick={handleShare}
            disabled={isSharing}
          >
            {isSharing ? 'Sharing…' : 'Share'}
          </button>
        </div>
      </header>

      {actionMessage && (
        <div className="action-feedback" role="status">
          {actionMessage}
        </div>
      )}

      <main className="result-main">
        <ScanSummary
          summary={currentScan.summary}
          url={currentScan.url}
          timestamp={currentScan.timestamp}
          diagnostics={currentScan.diagnostics}
        />

        <div className="result-content">
          {selectedIssue ? (
            <div className="issue-detail-view">
              <IssueDetail issue={selectedIssue} onClose={handleCloseDetail} />
            </div>
          ) : (
            <IssueList
              issues={currentScan.issues}
              onIssueClick={handleIssueClick}
            />
          )}
        </div>
      </main>
    </div>
  );
};

