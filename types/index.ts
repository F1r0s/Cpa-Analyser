// ============================================================
// Shared TypeScript types for the CPA Marketing Research Hub
// ============================================================

export type ContentType = 'game' | 'movie';

export interface SearchRequest {
  query: string;
  type: ContentType;
  isMobile: boolean;
}

export interface CountryInterest {
  country: string;
  countryCode: string;
  percentage: number;
  flag: string;
}

export interface PlatformData {
  platform: 'google' | 'youtube' | 'tiktok';
  searchVolumePct: number;       // 0–100 relative score
  postCount?: string;            // Raw post/video count string
  trend: 'rising' | 'stable' | 'falling';
  available: boolean;
  error?: string;
}

export type DifficultyLevel = 'Low' | 'Medium' | 'High';

export interface ResearchResult {
  query: string;
  type: ContentType;
  isMobile: boolean;
  overallSearchVolumePct: number;    // Weighted average across platforms
  difficulty: DifficultyLevel;
  difficultyScore: number;           // 0–100 numeric
  topCountries: CountryInterest[];
  platforms: PlatformData[];
  cachedAt?: number;
  error?: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: string;
}
