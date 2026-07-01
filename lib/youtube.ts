// ============================================================
// YouTube Data API v3 client
// Requires: YOUTUBE_API_KEY environment variable
// Free quota: 10,000 units/day. Search = ~100 units.
// ============================================================

import axios from 'axios';
import type { PlatformData } from '@/types';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
const TIMEOUT_MS = 8000;

interface YtSearchItem {
  id: { videoId: string };
}

interface YtVideoSnippet {
  statistics?: {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  };
}

// Map total result count to a 0–100 competition difficulty score
function computeDifficultyScore(totalResults: number, avgViews: number): number {
  // High result count = hard; also consider if top results have huge view counts
  const resultScore = Math.min((totalResults / 500000) * 60, 60);
  const viewScore = Math.min((avgViews / 1000000) * 40, 40);
  return Math.round(resultScore + viewScore);
}

// Normalize total results count to a 0–100 relative interest score
function resultCountToVolumePct(totalResults: number): number {
  // Log scale: 1M+ = 100, 100k = 70, 10k = 40, 1k = 20
  if (totalResults <= 0) return 0;
  const log = Math.log10(totalResults);
  return Math.min(Math.round((log / 7) * 100), 100);
}

export async function fetchYouTubeData(
  query: string
): Promise<{ platformData: PlatformData; difficultyScore: number }> {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return {
      platformData: {
        platform: 'youtube',
        searchVolumePct: 0,
        trend: 'stable',
        available: false,
        error: 'YOUTUBE_API_KEY not configured',
      },
      difficultyScore: 0,
    };
  }

  try {
    // Step 1: Search for videos
    const searchResponse = await axios.get(`${YT_API_BASE}/search`, {
      timeout: TIMEOUT_MS,
      params: {
        part: 'id,snippet',
        q: query,
        type: 'video',
        maxResults: 10,
        order: 'relevance',
        key: apiKey,
      },
    });

    const items: YtSearchItem[] = searchResponse.data?.items || [];
    const totalResults: number = searchResponse.data?.pageInfo?.totalResults || 0;
    const videoIds = items.map((i) => i.id?.videoId).filter(Boolean);

    // Step 2: Get statistics for top 10 videos
    let avgViews = 0;
    let trend: 'rising' | 'stable' | 'falling' = 'stable';

    if (videoIds.length > 0) {
      const statsResponse = await axios.get(`${YT_API_BASE}/videos`, {
        timeout: TIMEOUT_MS,
        params: {
          part: 'statistics,snippet',
          id: videoIds.join(','),
          key: apiKey,
        },
      });

      const videoItems: YtVideoSnippet[] = statsResponse.data?.items || [];
      const viewCounts = videoItems
        .map((v) => parseInt(v.statistics?.viewCount || '0', 10))
        .filter((v) => v > 0);

      if (viewCounts.length > 0) {
        avgViews = viewCounts.reduce((a, b) => a + b, 0) / viewCounts.length;

        // Trend: compare first half vs second half view counts
        const half = Math.floor(viewCounts.length / 2);
        if (half > 0) {
          const firstHalf = viewCounts.slice(0, half).reduce((a, b) => a + b, 0) / half;
          const secondHalf = viewCounts.slice(half).reduce((a, b) => a + b, 0) / (viewCounts.length - half);
          if (secondHalf > firstHalf * 1.2) trend = 'rising';
          else if (secondHalf < firstHalf * 0.8) trend = 'falling';
        }
      }
    }

    const searchVolumePct = resultCountToVolumePct(totalResults);
    const difficultyScore = computeDifficultyScore(totalResults, avgViews);

    const postCountStr =
      totalResults >= 1000000
        ? `${(totalResults / 1000000).toFixed(1)}M videos`
        : totalResults >= 1000
        ? `${(totalResults / 1000).toFixed(0)}K videos`
        : `${totalResults} videos`;

    return {
      platformData: {
        platform: 'youtube',
        searchVolumePct,
        postCount: postCountStr,
        trend,
        available: true,
      },
      difficultyScore,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return {
      platformData: {
        platform: 'youtube',
        searchVolumePct: 0,
        trend: 'stable',
        available: false,
        error: message,
      },
      difficultyScore: 0,
    };
  }
}
