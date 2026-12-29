import { animeCoverHintScore } from './animeCoverPreference';
import {
  DEFAULT_MUSIC_CURATOR_PREFERENCES,
  normalizeMusicCuratorPreferences,
  type MusicCuratorPreferences,
} from './musicCuratorPolicy';

export interface MusicCandidate {
  id: string;
  title: string;
  trendingScore?: number;
  moodTags?: string[];
  selectionCount?: number;
  lastSelectedAt?: string;
}

export interface MusicRankingOptions {
  preferences?: unknown;
  mood?: string | null;
  now?: Date;
}

export interface RankedMusicCandidate {
  candidate: MusicCandidate;
  score: number;
  reasons: string[];
}

const normalizeTag = (value: string): string =>
  value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();


const moodKeywords: Readonly<Record<string, readonly string[]>> = Object.freeze({
  happy: ['upbeat', 'joyful', 'bright', 'cheerful', 'dance', 'pop'],
  cheerful: ['upbeat', 'joyful', 'bright', 'cheerful', 'dance', 'pop'],
  excited: ['energetic', 'fast', 'rock', 'dance', 'upbeat'],
  gentle: ['calm', 'soft', 'acoustic', 'piano', 'ballad'],
  sleepy: ['calm', 'soft', 'ambient', 'piano', 'relaxing'],
  sad: ['ballad', 'slow', 'soft', 'piano', 'melancholy'],
  worried: ['calm', 'soft', 'ambient', 'acoustic'],
  thinking: ['instrumental', 'ambient', 'piano', 'acoustic'],
  surprised: ['energetic', 'bright', 'upbeat'],
  embarrassed: ['gentle', 'soft', 'acoustic'],
  angry: ['rock', 'intense', 'energetic'],
  neutral: [],
});

/** Only explicit title words create mood tags; this is a lightweight hint, not audio analysis. */
export function inferMusicMoodTags(title: string): string[] {
  const text = normalizeTag(title);
  const descriptors = ['upbeat', 'joyful', 'bright', 'cheerful', 'dance', 'pop',
    'energetic', 'fast', 'rock', 'calm', 'soft', 'acoustic', 'piano', 'ballad',
    'ambient', 'relaxing', 'slow', 'melancholy', 'instrumental', 'intense', 'gentle'];
  return descriptors.filter(tag => text.includes(tag));
}

export function musicMoodTagsFor(mood: string | null | undefined, title: string): string[] {
  const key = typeof mood === 'string' ? normalizeTag(mood) : '';
  const keywords = moodKeywords[key] ?? [];
  const text = normalizeTag(title);
  return keywords.some(word => text.includes(word)) ? [key] : [];
}

const validCandidate = (value: unknown): value is MusicCandidate => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(item.id) &&
    typeof item.title === 'string' && !!item.title.trim() && item.title.length <= 200;
};

const boundedScore = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 0;

/**
 * Rank already-discovered song candidates. This is a preference/ranking layer,
 * not a content-safety review, rights check, download decision, or audio analysis.
 */
export function rankMusicCandidates(
  candidates: readonly unknown[],
  options: MusicRankingOptions = {},
): RankedMusicCandidate[] {
  const preferences: MusicCuratorPreferences = normalizeMusicCuratorPreferences(
    options.preferences ?? DEFAULT_MUSIC_CURATOR_PREFERENCES,
  );
  const now = options.now ?? new Date();
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid music ranking time.');

  const mood = typeof options.mood === 'string' ? normalizeTag(options.mood) : '';
  const seen = new Set<string>();

  return candidates.flatMap((raw, index) => {
    if (!validCandidate(raw) || seen.has(raw.id)) return [];
    seen.add(raw.id);

    const candidate: MusicCandidate = {
      id: raw.id,
      title: raw.title.trim(),
      ...(typeof raw.trendingScore === 'number' ? { trendingScore: raw.trendingScore } : {}),
      ...(Array.isArray(raw.moodTags) ? {
        moodTags: raw.moodTags.filter((tag): tag is string =>
          typeof tag === 'string' && tag.length <= 40).slice(0, 20),
      } : {}),
      ...(typeof raw.selectionCount === 'number' ? { selectionCount: raw.selectionCount } : {}),
      ...(typeof raw.lastSelectedAt === 'string' ? { lastSelectedAt: raw.lastSelectedAt } : {}),
    };

    // English-language hints alone are not evidence that a title is anime-related.
    const anime = animeCoverHintScore(candidate.title) >= 3;
    if (!anime && !preferences.allowNonAnime) return [];

    const trend = boundedScore(candidate.trendingScore) / 10;
    const tags = new Set((candidate.moodTags ?? []).map(normalizeTag).filter(Boolean));
    const moodMatch = !!mood && tags.has(mood);
    const count = typeof candidate.selectionCount === 'number' &&
      Number.isFinite(candidate.selectionCount) ? Math.max(0, Math.min(100, candidate.selectionCount)) : 0;

    let recentFactor = 0;
    if (candidate.lastSelectedAt && Number.isFinite(Date.parse(candidate.lastSelectedAt))) {
      const ageDays = Math.max(0, (now.getTime() - Date.parse(candidate.lastSelectedAt)) / 86_400_000);
      recentFactor = Math.max(0, 1 - ageDays / 30);
    }

    const animePoints = anime ? preferences.animePriority : 0;
    const trendPoints = preferences.trendingPriority * trend;
    const moodPoints = moodMatch ? preferences.moodFitPriority : 0;
    const noveltyPoints = preferences.noveltyPriority / (1 + count);
    const repeatPoints = preferences.repeatPenalty * recentFactor;
    const score = animePoints + trendPoints + moodPoints + noveltyPoints - repeatPoints;

    const reasons: string[] = [];
    if (anime) reasons.push('anime preference');
    if (trend > 0) reasons.push('trending signal');
    if (moodMatch) reasons.push('mood match');
    if (count === 0 && recentFactor === 0) reasons.push('fresh pick');
    if (recentFactor > 0) reasons.push('recently selected');
    if (!reasons.length) reasons.push('general music preference');

    return [{ candidate, score, reasons, index }];
  }).sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ candidate, score, reasons }) => ({ candidate, score, reasons }));
}
