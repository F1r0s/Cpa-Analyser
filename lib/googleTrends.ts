// ============================================================
// Google Trends scraper — uses the unofficial Trends JSON API
// No API key required. Rate limit: ~10 req/min per IP.
// ============================================================

import axios from 'axios';
import type { CountryInterest, PlatformData } from '@/types';

const TRENDS_BASE = 'https://trends.google.com';
const TIMEOUT_MS = 8000;

// Country code → flag emoji helper
function countryFlag(code: string): string {
  if (!code || code.length !== 2) return '🌍';
  const codePoints = [...code.toUpperCase()].map(
    (c) => 127397 + c.charCodeAt(0)
  );
  return String.fromCodePoint(...codePoints);
}

// Country name map for common codes returned by Trends
const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States', GB: 'United Kingdom', IN: 'India', BR: 'Brazil',
  CA: 'Canada', AU: 'Australia', DE: 'Germany', FR: 'France', MX: 'Mexico',
  PH: 'Philippines', ID: 'Indonesia', NG: 'Nigeria', ZA: 'South Africa',
  JP: 'Japan', KR: 'South Korea', PK: 'Pakistan', BD: 'Bangladesh',
  TR: 'Turkey', EG: 'Egypt', TH: 'Thailand', VN: 'Vietnam', AR: 'Argentina',
  CO: 'Colombia', IT: 'Italy', ES: 'Spain', NL: 'Netherlands', SE: 'Sweden',
  NO: 'Norway', PL: 'Poland', RU: 'Russia', UA: 'Ukraine', RO: 'Romania',
};

interface TrendsWidget {
  token: string;
  request: Record<string, unknown>;
}

// Step 1: Get session token from the explore endpoint
async function fetchToken(query: string): Promise<{ token: string; cookie: string } | null> {
  try {
    const comparisonItem = JSON.stringify([{ keyword: query, geo: '', time: 'today 12-m' }]);
    const url = `${TRENDS_BASE}/trends/api/explore?hl=en-US&tz=-60&req=${encodeURIComponent(
      JSON.stringify({ comparisonItem: [{ keyword: query, geo: '', time: 'today 12-m' }], category: 0, property: '' })
    )}`;

    const response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: 'https://trends.google.com/trends/explore',
      },
      withCredentials: false,
    });

    const cookie = (response.headers['set-cookie'] || []).join('; ');
    // Response starts with ")]}',\n" — strip it
    const text: string = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    const jsonStr = text.replace(/^\)\]\}',\n/, '');
    const parsed = JSON.parse(jsonStr);
    const widgets: TrendsWidget[] = parsed?.widgets || [];

    // Widget 0 = interest over time, Widget 3 = geo
    const geoWidget = widgets.find((w: TrendsWidget) => w.request && JSON.stringify(w.request).includes('GEO_MAP'));
    const timeWidget = widgets[0];

    return {
      token: geoWidget?.token || timeWidget?.token || '',
      cookie,
    };
  } catch {
    return null;
  }
}

// Step 2: Fetch geographic interest data
async function fetchGeoData(
  query: string,
  token: string,
  cookie: string
): Promise<CountryInterest[]> {
  try {
    const req = JSON.stringify({
      restriction: { keyword: query, geo: '', time: 'today 12-m', property: '' },
      keywordType: 'QUERY',
      metric: ['TOP'],
      trendinessSettings: { compareTime: 'today 1-m' },
      requestOptions: { property: '', backend: 'IZG', category: 0 },
      userConfig: { userType: 'USER_TYPE_LEGIT_USER' },
    });

    const url = `${TRENDS_BASE}/trends/api/widgetdata/comparedgeo?hl=en-US&tz=-60&req=${encodeURIComponent(req)}&token=${token}&tz=-60`;

    const response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: cookie,
        Referer: 'https://trends.google.com/trends/explore',
      },
    });

    const text: string = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    const jsonStr = text.replace(/^\)\]\}',\n/, '');
    const parsed = JSON.parse(jsonStr);
    const geoItems: Array<{ geoCode: string; geoName: string; value: number[] }> =
      parsed?.default?.geoMapData || [];

    const maxValue = Math.max(...geoItems.map((g) => g.value?.[0] ?? 0), 1);

    return geoItems.slice(0, 5).map((g) => {
      const code = g.geoCode || '';
      const pct = Math.round(((g.value?.[0] ?? 0) / maxValue) * 100);
      return {
        country: g.geoName || COUNTRY_NAMES[code] || code,
        countryCode: code,
        percentage: pct,
        flag: countryFlag(code),
      };
    });
  } catch {
    return [];
  }
}

// Step 3: Fetch interest over time — returns 0–100 average score
async function fetchTimelineScore(query: string, token: string, cookie: string): Promise<number> {
  try {
    const req = JSON.stringify({
      time: 'today 12-m',
      resolution: 'WEEK',
      locale: 'en-US',
      comparisonItem: [{ geo: {}, complexKeywordsRestriction: { keyword: [{ type: 'BROAD', value: query }] } }],
      requestOptions: { property: '', backend: 'IZG', category: 0 },
      userConfig: { userType: 'USER_TYPE_LEGIT_USER' },
    });

    const url = `${TRENDS_BASE}/trends/api/widgetdata/multiline?hl=en-US&tz=-60&req=${encodeURIComponent(req)}&token=${token}`;

    const response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Cookie: cookie,
        Referer: 'https://trends.google.com/trends/explore',
      },
    });

    const text: string = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    const jsonStr = text.replace(/^\)\]\}',\n/, '');
    const parsed = JSON.parse(jsonStr);
    const timelineData: Array<{ value: number[] }> =
      parsed?.default?.timelineData || [];

    if (timelineData.length === 0) return 0;

    const values = timelineData.map((d) => d.value?.[0] ?? 0).filter((v) => v > 0);
    const avg = values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

    // Last 4 weeks trend direction
    return Math.min(avg, 100);
  } catch {
    return 0;
  }
}

// Determine trend direction from timeline
async function getTrend(query: string, token: string, cookie: string): Promise<'rising' | 'stable' | 'falling'> {
  try {
    const req = JSON.stringify({
      time: 'today 3-m',
      resolution: 'WEEK',
      locale: 'en-US',
      comparisonItem: [{ geo: {}, complexKeywordsRestriction: { keyword: [{ type: 'BROAD', value: query }] } }],
      requestOptions: { property: '', backend: 'IZG', category: 0 },
      userConfig: { userType: 'USER_TYPE_LEGIT_USER' },
    });

    const url = `${TRENDS_BASE}/trends/api/widgetdata/multiline?hl=en-US&tz=-60&req=${encodeURIComponent(req)}&token=${token}`;

    const response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Cookie: cookie,
        Referer: 'https://trends.google.com/trends/explore',
      },
    });

    const text: string = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    const jsonStr = text.replace(/^\)\]\}',\n/, '');
    const parsed = JSON.parse(jsonStr);
    const timelineData: Array<{ value: number[] }> = parsed?.default?.timelineData || [];

    if (timelineData.length < 4) return 'stable';

    const recent = timelineData.slice(-4).map((d) => d.value?.[0] ?? 0);
    const older = timelineData.slice(-8, -4).map((d) => d.value?.[0] ?? 0);
    const avgRecent = recent.reduce((a, b) => a + b, 0) / recent.length;
    const avgOlder = older.reduce((a, b) => a + b, 0) / (older.length || 1);

    if (avgRecent > avgOlder * 1.1) return 'rising';
    if (avgRecent < avgOlder * 0.9) return 'falling';
    return 'stable';
  } catch {
    return 'stable';
  }
}

// Main export: fetch Google Trends data for a query
export async function fetchGoogleTrends(
  query: string
): Promise<{ platformData: PlatformData; countries: CountryInterest[] }> {
  try {
    const tokenData = await fetchToken(query);

    if (!tokenData || !tokenData.token) {
      return {
        platformData: {
          platform: 'google',
          searchVolumePct: 0,
          trend: 'stable',
          available: false,
          error: 'Could not fetch Google Trends token',
        },
        countries: [],
      };
    }

    const [score, countries, trend] = await Promise.all([
      fetchTimelineScore(query, tokenData.token, tokenData.cookie),
      fetchGeoData(query, tokenData.token, tokenData.cookie),
      getTrend(query, tokenData.token, tokenData.cookie),
    ]);

    return {
      platformData: {
        platform: 'google',
        searchVolumePct: score,
        trend,
        available: true,
      },
      countries,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return {
      platformData: {
        platform: 'google',
        searchVolumePct: 0,
        trend: 'stable',
        available: false,
        error: message,
      },
      countries: [],
    };
  }
}
