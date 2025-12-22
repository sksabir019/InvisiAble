import React, { useState } from 'react';

interface ScanFormProps {
  onSubmit: (url: string) => void;
  isLoading?: boolean;
}

export const ScanForm: React.FC<ScanFormProps> = ({ onSubmit, isLoading = false }) => {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="scan-form">
      <div className="form-group">
        <label htmlFor="url-input">Enter URL to scan</label>
        <input
          id="url-input"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          required
          disabled={isLoading}
        />
      </div>
      <button type="submit" disabled={isLoading || !url.trim()}>
        {isLoading ? 'Scanning...' : 'Start Scan'}
      </button>
    </form>
  );
};
