export type MusicContentRating = 'general' | 'teen' | 'adult' | 'unknown';
export type MusicContentDecision = 'allow' | 'block' | 'review';

export interface MusicContentAssessment {
  rating: MusicContentRating;
  reviewComplete: boolean;
  explicitSexualContent: boolean;
  hateContent: boolean;
  extremeViolence: boolean;
}

export interface MusicCuratorPreferences {
  /** Ranking hints only; anime preference must never exclude other suitable music. */
  animePriority: number;
  trendingPriority: number;
  moodFitPriority: number;
  noveltyPriority: number;
  repeatPenalty: number;
  allowNonAnime: boolean;
}

export const DEFAULT_MUSIC_CURATOR_PREFERENCES: Readonly<MusicCuratorPreferences> = Object.freeze({
  animePriority: 8,
  trendingPriority: 5,
  moodFitPriority: 6,
  noveltyPriority: 4,
  repeatPenalty: 7,
  allowNonAnime: true,
});

const priorities = ['animePriority', 'trendingPriority', 'moodFitPriority', 'noveltyPriority', 'repeatPenalty'] as const;

/** Invalid or older persisted settings safely fall back to conservative defaults. */
export function normalizeMusicCuratorPreferences(value: unknown): MusicCuratorPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...DEFAULT_MUSIC_CURATOR_PREFERENCES };
  }
  const raw = value as Record<string, unknown>;
  const result: MusicCuratorPreferences = { ...DEFAULT_MUSIC_CURATOR_PREFERENCES };
  for (const key of priorities) {
    const candidate = raw[key];
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0 && candidate <= 10) {
      result[key] = candidate;
    }
  }
  if (typeof raw.allowNonAnime === 'boolean') result.allowNonAnime = raw.allowNonAnime;
  return result;
}

/**
 * Evaluate an already-produced content assessment. This function does not infer
 * ratings or inspect lyrics; discovery/review must supply the assessment.
 * Unknown or incomplete evidence is never silently treated as safe.
 */
export function assessMusicContent(value: unknown): MusicContentDecision {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'review';
  const assessment = value as Record<string, unknown>;
  const rating = assessment.rating;
  if (rating === 'adult') return 'block';
  if (assessment.explicitSexualContent === true || assessment.hateContent === true ||
      assessment.extremeViolence === true) return 'block';

  const validRating = rating === 'general' || rating === 'teen';
  const completeFlags = typeof assessment.explicitSexualContent === 'boolean' &&
    typeof assessment.hateContent === 'boolean' && typeof assessment.extremeViolence === 'boolean';
  if (!validRating || assessment.reviewComplete !== true || !completeFlags) return 'review';
  return 'allow';
}
