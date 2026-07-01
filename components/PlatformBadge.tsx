'use client';

import React from 'react';

interface PlatformBadgeProps {
  platform: 'google' | 'youtube' | 'tiktok';
  searchVolumePct: number;
  postCount?: string;
  trend: 'rising' | 'stable' | 'falling';
  available: boolean;
  error?: string;
}

const PLATFORM_CONFIG = {
  google: {
    label: 'Google Trends',
    icon: '🔍',
    color: 'var(--color-google)',
    gradient: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
    description: 'Relative search interest',
  },
  youtube: {
    label: 'YouTube',
    icon: '▶️',
    color: 'var(--color-youtube)',
    gradient: 'linear-gradient(135deg, #ff0000 0%, #cc0000 100%)',
    description: 'Video search results',
  },
  tiktok: {
    label: 'TikTok',
    icon: '🎵',
    color: 'var(--color-tiktok)',
    gradient: 'linear-gradient(135deg, #ff0050 0%, #00f2ea 100%)',
    description: 'Hashtag post count',
  },
};

const TREND_CONFIG = {
  rising: { icon: '📈', label: 'Rising', color: '#22c55e' },
  stable: { icon: '➡️', label: 'Stable', color: '#f59e0b' },
  falling: { icon: '📉', label: 'Falling', color: '#ef4444' },
};

// Radial SVG progress ring
function ProgressRing({
  pct,
  color,
  size = 72,
}: {
  pct: number;
  color: string;
  size?: number;
}) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${pct}% search volume`}
      className="progress-ring"
    >
      {/* Background ring */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="6"
      />
      {/* Progress ring */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)' }}
      />
      {/* Center text */}
      <text
        x={size / 2}
        y={size / 2 + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="white"
        fontSize="14"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        {pct}%
      </text>
    </svg>
  );
}

export function PlatformBadge({
  platform,
  searchVolumePct,
  postCount,
  trend,
  available,
  error,
}: PlatformBadgeProps) {
  const config = PLATFORM_CONFIG[platform];
  const trendConfig = TREND_CONFIG[trend];

  return (
    <div
      className={`platform-badge ${!available ? 'unavailable' : ''}`}
      id={`platform-${platform}`}
      role="region"
      aria-label={`${config.label} metrics`}
    >
      {/* Header */}
      <div className="badge-header">
        <div className="badge-icon" style={{ background: config.gradient }}>
          {config.icon}
        </div>
        <div className="badge-title">
          <span className="badge-label">{config.label}</span>
          <span className="badge-desc">{config.description}</span>
        </div>
        {available && (
          <div className="badge-trend" style={{ color: trendConfig.color }}>
            <span>{trendConfig.icon}</span>
            <span className="trend-label">{trendConfig.label}</span>
          </div>
        )}
      </div>

      {/* Content */}
      {available ? (
        <div className="badge-content">
          <ProgressRing pct={searchVolumePct} color={config.color} />
          <div className="badge-meta">
            <div className="meta-row">
              <span className="meta-label">Interest Score</span>
              <span className="meta-value">{searchVolumePct}%</span>
            </div>
            {postCount && (
              <div className="meta-row">
                <span className="meta-label">Volume</span>
                <span className="meta-value">{postCount}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="badge-error">
          <span className="error-icon">⚠️</span>
          <span className="error-msg">{error || 'Data unavailable'}</span>
        </div>
      )}
    </div>
  );
}
