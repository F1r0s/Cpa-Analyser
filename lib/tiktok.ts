// ============================================================
// TikTok public hashtag scraper
// Targets: https://www.tiktok.com/tag/<hashtag>
// No login required. Parses __NEXT_DATA__ JSON embedded in HTML.
// ============================================================

import axios from 'axios';
import * as cheerio from 'cheerio';
import type { PlatformData } from '@/types';

const TIMEOUT_MS = 8000;

// Format a raw post count number to a human-readable string
function formatPostCount(count: number): string {
  if (count >= 1_000_000_000) return `${(count / 1_000_000_000).toFixed(1)}B posts`;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M posts`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(0)}K posts`;
  return `${count} posts`;
}

// Map post count to a 0–100 relative volume score (log scale)
function postCountToVolumePct(count: number): number {
  if (count <= 0) return 0;
  const log = Math.log10(count);
  // 1B posts = 100, 100M = 80, 10M = 60, 1M = 40, 100K = 25
  return Math.min(Math.round((log / 9) * 100), 100);
}

// Clean a query into a hashtag-safe string
function queryToHashtag(query: string): string {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

export async function fetchTikTokData(query: string): Promise<PlatformData> {
  const hashtag = queryToHashtag(query);

  if (!hashtag) {
    return {
      platform: 'tiktok',
      searchVolumePct: 0,
      trend: 'stable',
      available: false,
      error: 'Invalid hashtag',
    };
  }

  const url = `https://www.tiktok.com/tag/${encodeURIComponent(hashtag)}`;

  try {
    const response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        Referer: 'https://www.tiktok.com/',
        'sec-fetch-dest': 'document',
        'sec-fetch-mode': 'navigate',
        'sec-fetch-site': 'same-origin',
      },
      maxRedirects: 3,
      validateStatus: (s) => s < 500,
    });

    const html: string = response.data as string;
    const $ = cheerio.load(html);

    // Strategy 1: Parse __NEXT_DATA__ script tag
    const nextDataScript = $('#__NEXT_DATA__').html() || $('script#__NEXT_DATA__').html();
    let postCount = 0;

    if (nextDataScript) {
      try {
        const nextData = JSON.parse(nextDataScript);
        // Navigate TikTok's data structure
        const challengeData =
          nextData?.props?.pageProps?.challenge ||
          nextData?.props?.pageProps?.challengeInfo?.challenge ||
          nextData?.props?.serverSideProps?.challengeInfo?.challenge;

        const viewCount =
          challengeData?.stats?.videoCount ||
          challengeData?.videoCount ||
          challengeData?.stats?.viewCount ||
          0;

        postCount = parseInt(String(viewCount), 10) || 0;
      } catch {
        // fallback to strategy 2
      }
    }

    // Strategy 2: Look for SIGI_STATE script (newer TikTok structure)
    if (postCount === 0) {
      const sigiScript = $('script#SIGI_STATE').html() || '';
      if (sigiScript) {
        try {
          const sigiData = JSON.parse(sigiScript);
          const challengeObj = Object.values(sigiData?.ChallengePage || {}) as Array<{
            challengeInfo?: { challenge?: { stats?: { videoCount?: number } } };
          }>;
          if (challengeObj.length > 0) {
            postCount =
              challengeObj[0]?.challengeInfo?.challenge?.stats?.videoCount || 0;
          }
        } catch {
          // fallback to strategy 3
        }
      }
    }

    // Strategy 3: Regex search for videoCount in raw HTML
    if (postCount === 0) {
      const match = html.match(/"videoCount"\s*:\s*(\d+)/);
      if (match) postCount = parseInt(match[1], 10);
    }

    // Strategy 4: Look for viewCount in meta tags
    if (postCount === 0) {
      const metaMatch = html.match(/"viewCount"\s*:\s*"?([\d,]+)"?/);
      if (metaMatch) postCount = parseInt(metaMatch[1].replace(/,/g, ''), 10);
    }

    const searchVolumePct = postCountToVolumePct(postCount);

    return {
      platform: 'tiktok',
      searchVolumePct,
      postCount: postCount > 0 ? formatPostCount(postCount) : 'Data unavailable',
      trend: searchVolumePct > 70 ? 'rising' : searchVolumePct > 30 ? 'stable' : 'falling',
      available: postCount > 0,
      error: postCount === 0 ? 'Could not extract post count from TikTok page' : undefined,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return {
      platform: 'tiktok',
      searchVolumePct: 0,
      trend: 'stable',
      available: false,
      error: `TikTok scrape failed: ${message}`,
    };
  }
}
