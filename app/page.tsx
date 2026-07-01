'use client';

import React, { useState, useCallback } from 'react';
import { SearchForm } from '@/components/SearchForm';
import { ResultsCard } from '@/components/ResultsCard';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import type { ResearchResult, SearchRequest } from '@/types';

export default function HomePage() {
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback(async (req: SearchRequest) => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }

      setResult(data as ResearchResult);

      // Smooth scroll to results
      setTimeout(() => {
        document.getElementById('results-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <>
      {/* Header */}
      <header style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '1rem 1.5rem' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '1.4rem' }}>🎯</span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              CPA Research Hub
            </span>
          </div>
          <nav style={{ display: 'flex', gap: '1.5rem' }}>
            <a
              href="#search-input"
              style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 500 }}
            >
              Search
            </a>
            <a
              href="https://console.cloud.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)', textDecoration: 'none', fontWeight: 600 }}
            >
              Get API Key →
            </a>
          </nav>
        </div>
      </header>

      <main className="main-content">
        {/* Hero */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-badge">
            <span>🎯</span>
            <span>CPA Marketing Intelligence</span>
          </div>
          <h1 className="hero-title" id="hero-title">
            Research Any Game or Movie.<br />Win With Data.
          </h1>
          <p className="hero-subtitle">
            Instantly pull search volume, competition difficulty, and geographic interest from Google Trends, YouTube &amp; TikTok — all in one place.
          </p>
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-value">3</div>
              <div className="hero-stat-label">Platforms Scraped</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">Live</div>
              <div className="hero-stat-label">Real-time Data</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">Free</div>
              <div className="hero-stat-label">No Subscription</div>
            </div>
          </div>
        </section>

        {/* Search Form */}
        <SearchForm onSearch={handleSearch} isLoading={isLoading} />

        {/* Loading */}
        {isLoading && <LoadingSpinner />}

        {/* Error */}
        {error && !isLoading && (
          <div className="error-banner" role="alert" aria-live="assertive" id="error-banner">
            <span className="error-banner-icon">❌</span>
            <div className="error-banner-body">
              <div className="error-banner-title">Research Failed</div>
              <p className="error-banner-msg">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {result && !isLoading && <ResultsCard result={result} />}
      </main>

      <footer className="footer">
        <p className="footer-text">
          CPA Research Hub — Powered by{' '}
          <a href="https://trends.google.com" target="_blank" rel="noopener noreferrer">Google Trends</a>,{' '}
          <a href="https://developers.google.com/youtube/v3" target="_blank" rel="noopener noreferrer">YouTube API</a>{' '}
          &amp;{' '}
          <a href="https://www.tiktok.com" target="_blank" rel="noopener noreferrer">TikTok</a>.
          <br />
          Data is for research purposes only. Respect each platform&apos;s Terms of Service.
        </p>
      </footer>
    </>
  );
}
