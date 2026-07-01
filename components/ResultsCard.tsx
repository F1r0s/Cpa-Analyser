'use client';

import React from 'react';
import type { ResearchResult, DifficultyLevel } from '@/types';
import { PlatformBadge } from './PlatformBadge';

interface ResultsCardProps {
  result: ResearchResult;
}

const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { color: string; bg: string; icon: string; desc: string }
> = {
  Low: {
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.15)',
    icon: '🟢',
    desc: 'Low competition — great opportunity for CPA campaigns',
  },
  Medium: {
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.15)',
    icon: '🟡',
    desc: 'Moderate competition — targeted campaigns can succeed',
  },
  High: {
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.15)',
    icon: '🔴',
    desc: 'High competition — requires strong creative and budget',
  },
};

// Animated bar for search volume
function VolumeBar({ pct }: { pct: number }) {
  const color =
    pct >= 70 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="volume-bar-wrapper">
      <div className="volume-bar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Overall search volume: ${pct}%`}>
        <div
          className="volume-bar-fill"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})` }}
        />
      </div>
      <span className="volume-bar-label">{pct}%</span>
    </div>
  );
}

// Country row with progress bar
function CountryRow({
  flag,
  country,
  percentage,
  rank,
}: {
  flag: string;
  country: string;
  percentage: number;
  rank: number;
}) {
  return (
    <div className="country-row" id={`country-rank-${rank}`}>
      <span className="country-rank">#{rank}</span>
      <span className="country-flag" aria-hidden="true">{flag}</span>
      <span className="country-name">{country}</span>
      <div className="country-bar-track">
        <div
          className="country-bar-fill"
          style={{ width: `${percentage}%` }}
          aria-label={`${percentage}% interest`}
        />
      </div>
      <span className="country-pct">{percentage}%</span>
    </div>
  );
}

export function ResultsCard({ result }: ResultsCardProps) {
  const diff = DIFFICULTY_CONFIG[result.difficulty];
  const typeLabel =
    result.type === 'game'
      ? result.isMobile
        ? '📱 Mobile Game'
        : '🎮 Game'
      : '🎬 Movie';

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <section className="results-card" id="results-section" aria-label="Research results">
      {/* Card Header */}
      <div className="results-header">
        <div className="results-meta">
          <span className="results-type-badge">{typeLabel}</span>
          <h2 className="results-title">{result.query}</h2>
          <span className="results-timestamp">Fetched at {timeStr}</span>
        </div>
        <div
          className="difficulty-badge"
          style={{ color: diff.color, background: diff.bg, borderColor: diff.color + '40' }}
          aria-label={`Competition difficulty: ${result.difficulty}`}
        >
          <span className="diff-icon">{diff.icon}</span>
          <div>
            <div className="diff-label">{result.difficulty} Competition</div>
            <div className="diff-desc">{diff.desc}</div>
          </div>
        </div>
      </div>

      {/* Overall Volume */}
      <div className="summary-section">
        <h3 className="section-title">Overall Search Volume</h3>
        <VolumeBar pct={result.overallSearchVolumePct} />
        <p className="volume-caption">
          Weighted average across Google Trends, YouTube &amp; TikTok
        </p>
      </div>

      {/* Top Countries */}
      {result.topCountries.length > 0 && (
        <div className="geo-section">
          <h3 className="section-title">🌍 Top Countries by Search Interest</h3>
          <div className="countries-list">
            {result.topCountries.map((c, i) => (
              <CountryRow
                key={c.countryCode || i}
                flag={c.flag}
                country={c.country}
                percentage={c.percentage}
                rank={i + 1}
              />
            ))}
          </div>
        </div>
      )}

      {/* Platform Breakdown */}
      <div className="platforms-section">
        <h3 className="section-title">📊 Platform Breakdown</h3>
        <div className="platforms-grid">
          {result.platforms.map((p) => (
            <PlatformBadge
              key={p.platform}
              platform={p.platform}
              searchVolumePct={p.searchVolumePct}
              postCount={p.postCount}
              trend={p.trend}
              available={p.available}
              error={p.error}
            />
          ))}
        </div>
      </div>

      {/* CPA Insight */}
      <div className="insight-box" aria-label="CPA marketing insight">
        <div className="insight-icon">💡</div>
        <div>
          <div className="insight-title">CPA Marketing Insight</div>
          <p className="insight-text">
            {result.difficulty === 'Low' &&
              `"${result.query}" has low competition with ${result.overallSearchVolumePct}% relative search interest — ideal for CPA campaigns with lower bids and higher ROI potential. Focus on countries like ${result.topCountries[0]?.country || 'top markets'} for maximum impact.`}
            {result.difficulty === 'Medium' &&
              `"${result.query}" sits in a competitive middle ground at ${result.overallSearchVolumePct}% interest. Use geo-targeting toward ${result.topCountries[0]?.country || 'top markets'} and ${result.topCountries[1]?.country || 'secondary markets'} for cost-effective CPA conversions.`}
            {result.difficulty === 'High' &&
              `"${result.query}" has ${result.overallSearchVolumePct}% search interest but high competition. Consider long-tail variations, seasonal angles, or focusing on emerging markets like ${result.topCountries[2]?.country || 'tier-2 regions'} to reduce CPL.`}
          </p>
        </div>
      </div>
    </section>
  );
}
