'use client';

import React, { useState } from 'react';
import type { ContentType, SearchRequest } from '@/types';

interface SearchFormProps {
  onSearch: (req: SearchRequest) => void;
  isLoading: boolean;
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ContentType>('game');
  const [isMobile, setIsMobile] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    onSearch({ query: query.trim(), type, isMobile });
  }

  return (
    <form className="search-form" onSubmit={handleSubmit} aria-label="Research search form">
      {/* Type Toggle */}
      <div className="type-toggle" role="group" aria-label="Content type">
        <button
          type="button"
          id="type-game"
          className={`toggle-btn ${type === 'game' ? 'active' : ''}`}
          onClick={() => setType('game')}
          aria-pressed={type === 'game'}
        >
          <span className="toggle-icon">🎮</span>
          <span>Game</span>
        </button>
        <button
          type="button"
          id="type-movie"
          className={`toggle-btn ${type === 'movie' ? 'active' : ''}`}
          onClick={() => setType('movie')}
          aria-pressed={type === 'movie'}
        >
          <span className="toggle-icon">🎬</span>
          <span>Movie</span>
        </button>
      </div>

      {/* Mobile Game Toggle */}
      {type === 'game' && (
        <div className="mobile-toggle" role="group" aria-label="Mobile game option">
          <label className="checkbox-label" htmlFor="mobile-toggle">
            <div className={`custom-toggle ${isMobile ? 'checked' : ''}`} aria-hidden="true">
              <div className="toggle-knob" />
            </div>
            <input
              type="checkbox"
              id="mobile-toggle"
              checked={isMobile}
              onChange={(e) => setIsMobile(e.target.checked)}
              className="sr-only"
            />
            <span className="checkbox-text">
              {isMobile ? '📱 Mobile Game' : '🖥️ Any Platform'}
            </span>
          </label>
        </div>
      )}

      {/* Search Input */}
      <div className="input-wrapper">
        <div className="input-icon" aria-hidden="true">
          {type === 'game' ? (isMobile ? '📱' : '🎮') : '🎬'}
        </div>
        <input
          id="search-input"
          type="text"
          className="search-input"
          placeholder={
            type === 'game'
              ? isMobile
                ? 'e.g. Candy Crush, Clash of Clans…'
                : 'e.g. Elden Ring, Minecraft…'
              : 'e.g. Inception, Avengers…'
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={100}
          minLength={2}
          required
          autoComplete="off"
          autoFocus
          aria-label="Search query"
        />
        {query && (
          <button
            type="button"
            className="clear-btn"
            onClick={() => setQuery('')}
            aria-label="Clear input"
          >
            ×
          </button>
        )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        id="search-submit"
        className={`search-btn ${isLoading ? 'loading' : ''}`}
        disabled={isLoading || query.trim().length < 2}
        aria-busy={isLoading}
      >
        {isLoading ? (
          <>
            <span className="btn-spinner" aria-hidden="true" />
            <span>Researching…</span>
          </>
        ) : (
          <>
            <span aria-hidden="true">🔍</span>
            <span>Research Now</span>
          </>
        )}
      </button>

      <p className="form-hint">
        Pulls live data from Google Trends, YouTube &amp; TikTok
      </p>
    </form>
  );
}
