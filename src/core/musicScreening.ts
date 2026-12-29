import { assessMusicContent, type MusicContentDecision, type MusicContentRating } from './musicCuratorPolicy';

/**
 * A screening report is evidence supplied by a metadata/lyrics reviewer.
 * This module validates that report; it does not fetch lyrics or perform
 * classification itself. Missing evidence must never become approval.
 */
export interface MusicScreeningReport {
  rating: MusicContentRating;
  ratingSourceUrl: string;
  lyricsSourceUrl: string;
  lyricsReviewed: boolean;
  reviewComplete: boolean;
  explicitSexualContent: boolean;
  hateContent: boolean;
  extremeViolence: boolean;
  checkedAt: string;
}

export interface MusicScreeningResult {
  decision: MusicContentDecision;
  reason: string;
}

function validPublicSource(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname &&
      !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

function validTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

export function evaluateMusicScreening(value: unknown): MusicScreeningResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { decision: 'review', reason: 'No screening evidence was supplied.' };
  }
  const report = value as Record<string, unknown>;

  // Known disallowed content is blocked even when the rest of the report is incomplete.
  if (report.rating === 'adult' || report.explicitSexualContent === true ||
      report.hateContent === true || report.extremeViolence === true) {
    return { decision: 'block', reason: 'The report identifies adult or disallowed content.' };
  }

  if (!validPublicSource(report.ratingSourceUrl) ||
      !validPublicSource(report.lyricsSourceUrl) ||
      report.lyricsReviewed !== true ||
      report.reviewComplete !== true ||
      !validTimestamp(report.checkedAt)) {
    return { decision: 'review', reason: 'Rating or lyric review evidence is missing or incomplete.' };
  }

  const decision = assessMusicContent(report);
  if (decision !== 'allow') {
    return {
      decision,
      reason: decision === 'block'
        ? 'The report identifies adult or disallowed content.'
        : 'The rating or content assessment remains uncertain.',
    };
  }
  return { decision: 'allow', reason: 'Complete, sourced metadata and lyric review found no disallowed flags.' };
}
