// ============================================================
// POST /api/research
// Aggregates data from Google Trends, YouTube, and TikTok
// Uses in-memory cache with configurable TTL
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import NodeCache from 'node-cache';
import { fetchGoogleTrends } from '@/lib/googleTrends';
import { fetchYouTubeData } from '@/lib/youtube';
import { fetchTikTokData } from '@/lib/tiktok';
import type {
  SearchRequest,
  ResearchResult,
  CountryInterest,
  DifficultyLevel,
} from '@/types';

// In-memory cache — lives for the lifetime of the serverless function instance
const cache = new NodeCache({
  stdTTL: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10),
  checkperiod: 120,
  useClones: false,
});

// Merge country interest arrays from multiple sources (Google Trends is primary)
function mergeCountries(
  primary: CountryInterest[],
  fallback: CountryInterest[]
): CountryInterest[] {
  if (primary.length > 0) return primary.slice(0, 3);
  if (fallback.length > 0) return fallback.slice(0, 3);
  return [];
}

// Compute overall difficulty label from a numeric score
function scoreToDifficulty(score: number): DifficultyLevel {
  if (score < 35) return 'Low';
  if (score < 65) return 'Medium';
  return 'High';
}

// Weighted average search volume: Google (50%) + YouTube (30%) + TikTok (20%)
function weightedVolume(g: number, yt: number, tt: number): number {
  const gw = g > 0 ? g * 0.5 : 0;
  const yw = yt > 0 ? yt * 0.3 : 0;
  const tw = tt > 0 ? tt * 0.2 : 0;

  const totalWeight = (g > 0 ? 0.5 : 0) + (yt > 0 ? 0.3 : 0) + (tt > 0 ? 0.2 : 0);
  if (totalWeight === 0) return 0;

  return Math.round((gw + yw + tw) / totalWeight);
}

// Validate and sanitize incoming request body
function validateBody(body: unknown): SearchRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;

  const query = typeof b.query === 'string' ? b.query.trim() : '';
  if (!query || query.length < 2 || query.length > 100) return null;

  const type = b.type === 'game' || b.type === 'movie' ? b.type : null;
  if (!type) return null;

  const isMobile = Boolean(b.isMobile);

  return { query, type, isMobile };
}

// Build the search query string for each platform
function buildSearchQuery(req: SearchRequest): string {
  if (req.type === 'game') {
    return req.isMobile ? `${req.query} mobile game` : `${req.query} game`;
  }
  return `${req.query} movie`;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const validated = validateBody(body);
  if (!validated) {
    return NextResponse.json(
      {
        error: 'Invalid request. Provide query (2–100 chars), type (game|movie), and isMobile (boolean).',
      },
      { status: 400 }
    );
  }

  const { query, type, isMobile } = validated;
  const searchQuery = buildSearchQuery(validated);
  const cacheKey = `${searchQuery.toLowerCase()}`;

  // Return cached result if available
  const cached = cache.get<ResearchResult>(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cachedAt: cached.cachedAt }, { status: 200 });
  }

  // Fire all three data sources concurrently with individual timeouts
  const withTimeout = <T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> =>
    Promise.race([promise, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))]);

  const googleFallback = {
    platformData: {
      platform: 'google' as const,
      searchVolumePct: 0,
      trend: 'stable' as const,
      available: false,
      error: 'Timeout',
    },
    countries: [] as CountryInterest[],
  };

  const ytFallback = {
    platformData: {
      platform: 'youtube' as const,
      searchVolumePct: 0,
      trend: 'stable' as const,
      available: false,
      error: 'Timeout',
    },
    difficultyScore: 0,
  };

  const ttFallback = {
    platform: 'tiktok' as const,
    searchVolumePct: 0,
    trend: 'stable' as const,
    available: false,
    error: 'Timeout',
  };

  const [googleResult, youtubeResult, tiktokResult] = await Promise.all([
    withTimeout(fetchGoogleTrends(searchQuery), 9000, googleFallback),
    withTimeout(fetchYouTubeData(searchQuery), 9000, ytFallback),
    withTimeout(fetchTikTokData(searchQuery), 9000, ttFallback),
  ]);

  // Aggregate difficulty score: YouTube is the best proxy for competition
  const rawDifficultyScore = youtubeResult.difficultyScore;
  // Adjust: mobile games tend to be slightly more competitive
  const adjustedScore = type === 'game' && isMobile
    ? Math.min(rawDifficultyScore + 8, 100)
    : rawDifficultyScore;

  const overallSearchVolumePct = weightedVolume(
    googleResult.platformData.searchVolumePct,
    youtubeResult.platformData.searchVolumePct,
    tiktokResult.searchVolumePct
  );

  // Merge top countries (Google Trends has the best geo data)
  const topCountries = mergeCountries(googleResult.countries, []);

  // Fill in percentage spread for top 3 countries if we have Trends data
  const normalizedCountries: CountryInterest[] = topCountries.map((c, i) => ({
    ...c,
    percentage: c.percentage || Math.max(40 - i * 12, 5),
  }));

  const result: ResearchResult = {
    query,
    type,
    isMobile,
    overallSearchVolumePct,
    difficulty: scoreToDifficulty(adjustedScore),
    difficultyScore: adjustedScore,
    topCountries: normalizedCountries,
    platforms: [
      googleResult.platformData,
      youtubeResult.platformData,
      tiktokResult,
    ],
    cachedAt: Date.now(),
  };

  cache.set(cacheKey, result);

  return NextResponse.json(result, { status: 200 });
}

// Health check
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    message: 'CPA Research API is running',
    version: '1.0.0',
    endpoints: ['POST /api/research'],
  });
}
