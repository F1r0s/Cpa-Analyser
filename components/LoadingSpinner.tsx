'use client';

import React from 'react';

export function LoadingSpinner() {
  return (
    <div className="loading-container" role="status" aria-live="polite">
      <div className="loading-orbs">
        <div className="orb orb-1" aria-hidden="true" />
        <div className="orb orb-2" aria-hidden="true" />
        <div className="orb orb-3" aria-hidden="true" />
      </div>
      <div className="loading-text">
        <p className="loading-headline">Scraping the web…</p>
        <p className="loading-sub">Querying Google Trends, YouTube &amp; TikTok</p>
      </div>
      <div className="loading-steps">
        <div className="step step-google">
          <span className="step-icon">🔍</span>
          <span>Google Trends</span>
          <span className="step-dots">
            <span />
            <span />
            <span />
          </span>
        </div>
        <div className="step step-youtube">
          <span className="step-icon">▶️</span>
          <span>YouTube</span>
          <span className="step-dots">
            <span />
            <span />
            <span />
          </span>
        </div>
        <div className="step step-tiktok">
          <span className="step-icon">🎵</span>
          <span>TikTok</span>
          <span className="step-dots">
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    </div>
  );
}
