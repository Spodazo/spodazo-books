import { RUDOLPH_STORY_LAST_WORD_END_AT } from "./rudolph-story-sync";

/** Rudolph revised PDF sing-along (28 leaves). Story pages 1–19 map to PDF pages 6–24. */
export const RUDOLPH_SONG_AUDIO_ASSET = "rudolph-the-red-nosed-reindeer.mp3";
export const RUDOLPH_SONG_AUDIO_URL = `/media/audio/${RUDOLPH_SONG_AUDIO_ASSET}?v=20261204`;

export const RUDOLPH_PDF_PAGE_COUNT = 28;
/** Printed story page 1 (“Up on the silver hills…”) is PDF page 6. */
export const RUDOLPH_STORY_PAGE_OFFSET = 5;

/** Music begins on the first interior leaf (PDF page 2), as the cover turns. */
export const RUDOLPH_MUSIC_START_PDF_PAGE = 2;
/** Preface is PDF page 5. It holds the longest share of the introduction. */
export const RUDOLPH_PREFACE_PDF_PAGE = 5;
export const RUDOLPH_SONG_FIRST_PDF_PAGE = 1 + RUDOLPH_STORY_PAGE_OFFSET;
/** Final verse is PDF page 24. “The End” is PDF page 25. */
export const RUDOLPH_SONG_LAST_PDF_PAGE = 19 + RUDOLPH_STORY_PAGE_OFFSET;
/**
 * The letter page stays on screen until the held “all” has finished.
 * On this recording that note ends at 249.3s. The turn is locked to that moment.
 */
export const RUDOLPH_PAGE12_HOLD_PDF_PAGE = 12 + RUDOLPH_STORY_PAGE_OFFSET;
export const RUDOLPH_PAGE12_HOLD_UNTIL = 249.3;

/** “The End” is the first leaf after the last sung page. */
export const RUDOLPH_SONG_OUTRO_FIRST_PDF_PAGE = RUDOLPH_SONG_LAST_PDF_PAGE + 1;
/** Cast of characters, PDF page 26. It turns after the song, in silence. */
export const RUDOLPH_SONG_CAST_OUTRO_PDF_PAGE = 26;
/** Seconds to show the cast before the last page. */
export const RUDOLPH_SONG_CAST_HOLD = 4;
/** Sleigh page, PDF page 27. It is the last page before the back cover. */
export const RUDOLPH_SONG_LAST_PAGE_PDF_PAGE = 27;
/** Seconds to linger on the last page before the back cover. */
export const RUDOLPH_SONG_LAST_PAGE_HOLD = 5;

/** @deprecated Use RUDOLPH_SONG_FIRST_PDF_PAGE */
export const RUDOLPH_SONG_FIRST_PAGE = RUDOLPH_SONG_FIRST_PDF_PAGE;
/** @deprecated Use RUDOLPH_SONG_LAST_PDF_PAGE */
export const RUDOLPH_SONG_END_PAGE = RUDOLPH_SONG_LAST_PDF_PAGE;
/** @deprecated Use RUDOLPH_SONG_OUTRO_FIRST_PDF_PAGE */
export const RUDOLPH_SONG_OUTRO_PAGE = RUDOLPH_SONG_OUTRO_FIRST_PDF_PAGE;

export function rudolphPdfPageForStoryPage(storyPage: number): number {
  return storyPage + RUDOLPH_STORY_PAGE_OFFSET;
}

/**
 * Seconds when each PDF page from the first interior leaf (2) through the last lyric leaf (24) should appear.
 * The introduction holds longest on the preface. The first verse arrives with the singing.
 * Santa’s call to the reindeer is its own page. The letter page stays through the held “all.”
 */
export const RUDOLPH_SONG_PAGE_CUES: readonly number[] = [
  0,
  2.4,
  5.2,
  9.0,
  23.9,
  42.3,
  74.8,
  103.8,
  105.9,
  114.8,
  125.8,
  145.8,
  167.8,
  178.8,
  197.8,
  218.8,
  249.3,
  252,
  273.8,
  295.8,
  RUDOLPH_STORY_LAST_WORD_END_AT[16]!,
  RUDOLPH_STORY_LAST_WORD_END_AT[17]!,
  RUDOLPH_STORY_LAST_WORD_END_AT[18]!,
];

/** Seconds when the last sung words finish. “The End” follows, and the song finishes on that page. */
export const RUDOLPH_SONG_LAST_WORD_AT = RUDOLPH_STORY_LAST_WORD_END_AT[19]!;
/** Recorded length of Rudolph-the-red-nosed-reindeer.mp3 (seconds). */
export const RUDOLPH_SONG_DURATION = 396.92;

/** Cast page turns when the recording ends. The sleigh page follows, then the back cover. */
export const RUDOLPH_SONG_CAST_AT = RUDOLPH_SONG_DURATION;
export const RUDOLPH_SONG_LAST_PAGE_AT = RUDOLPH_SONG_CAST_AT + RUDOLPH_SONG_CAST_HOLD;

export const RUDOLPH_SONG_OUTRO_CUES: readonly [number, number][] = [
  [RUDOLPH_SONG_LAST_WORD_AT, 25],
  [RUDOLPH_SONG_CAST_AT, RUDOLPH_SONG_CAST_OUTRO_PDF_PAGE],
  [RUDOLPH_SONG_LAST_PAGE_AT, RUDOLPH_SONG_LAST_PAGE_PDF_PAGE],
  [RUDOLPH_SONG_LAST_PAGE_AT + RUDOLPH_SONG_LAST_PAGE_HOLD, 28],
];

/** Seconds when sing-along turns from the last page to the back cover. */
export const RUDOLPH_SONG_BACK_COVER_AT = RUDOLPH_SONG_LAST_PAGE_AT + RUDOLPH_SONG_LAST_PAGE_HOLD;

export function rudolphSongCueForPdfPage(pdfPage: number): number | undefined {
  if (pdfPage < RUDOLPH_MUSIC_START_PDF_PAGE || pdfPage > RUDOLPH_SONG_LAST_PDF_PAGE) return undefined;
  return RUDOLPH_SONG_PAGE_CUES[pdfPage - RUDOLPH_MUSIC_START_PDF_PAGE];
}

/** @deprecated Use rudolphSongCueForPdfPage */
export function rudolphSongCueForImage(imageNumber: number): number | undefined {
  return rudolphSongCueForPdfPage(imageNumber);
}

export function rudolphSongPdfPageForTime(seconds: number): number {
  let best = 0;
  for (let page = RUDOLPH_MUSIC_START_PDF_PAGE; page <= RUDOLPH_SONG_LAST_PDF_PAGE; page += 1) {
    const cue = rudolphSongCueForPdfPage(page);
    if (cue == null) continue;
    const lead = page === RUDOLPH_SONG_LAST_PDF_PAGE ? 0 : 0.35;
    if (seconds + lead >= cue) best = page;
  }
  for (const [at, page] of RUDOLPH_SONG_OUTRO_CUES) {
    if (seconds >= at) best = Math.max(best, page);
  }
  return best;
}

/** @deprecated Use rudolphSongPdfPageForTime */
export function rudolphSongImageForTime(seconds: number): number {
  return rudolphSongPdfPageForTime(seconds);
}

export const RUDOLPH_SINGALONG_NOTE_PAGE = 2;
export const RUDOLPH_SINGALONG_NOTE_TEXT = "";

export type RudolphVerselessBriefSpread = {
  left: number;
  right: number;
  dwellMs: number;
  /** Wait until the song reaches this PDF page before starting the dwell timer. */
  startAfterPdfPage?: number;
};

/** Art pages now follow the recording cues, so nothing is skipped on a timer. */
export const RUDOLPH_VERSELESS_BRIEF_SPREADS: readonly RudolphVerselessBriefSpread[] = [];

export type RudolphSingalongNoteMetrics = {
  topPct: number;
  fontSizePct: number;
  color: string;
};

/** Percentages are relative to the displayed page image (see imageContentBox in the flipbook engine). */
export function rudolphSingalongNoteMetrics(imageWidth: number, imageHeight: number): RudolphSingalongNoteMetrics {
  const ratio = imageWidth / imageHeight;
  if (ratio < 0.75) {
    return { topPct: 91.1, fontSizePct: 1.182, color: "#6b0f28" };
  }
  return { topPct: 43.52, fontSizePct: 1.481, color: "#6a111f" };
}

export type RudolphSingAlongConfig = {
  audio: string;
  firstPage: number;
  endPage: number;
  outroFirstPage: number;
  lastWordAt: number;
  duration: number;
  cues: number[];
  outroCues: [number, number][];
  soundOnUrl: string;
  soundOffUrl: string;
  singalongNotePage: number;
  singalongNoteText: string;
  verselessBriefSpreads: RudolphVerselessBriefSpread[];
  /** While this PDF page is visible, song-follow will not turn forward before `until` seconds. */
  pageHold: { pdfPage: number; until: number };
};

/** Payload for facsimile / bundled flipbook engines. */
export function rudolphSingAlongConfig(baseUrl = "/"): RudolphSingAlongConfig {
  const root = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return {
    audio: RUDOLPH_SONG_AUDIO_URL,
    firstPage: RUDOLPH_MUSIC_START_PDF_PAGE,
    endPage: RUDOLPH_SONG_LAST_PDF_PAGE,
    outroFirstPage: RUDOLPH_SONG_OUTRO_FIRST_PDF_PAGE,
    lastWordAt: RUDOLPH_SONG_LAST_WORD_AT,
    duration: RUDOLPH_SONG_DURATION,
    cues: [...RUDOLPH_SONG_PAGE_CUES],
    outroCues: [...RUDOLPH_SONG_OUTRO_CUES],
    soundOnUrl: `${root}flipbooks/rudolph-the-red-nosed-reindeer/sound-on.webp`,
    soundOffUrl: `${root}flipbooks/rudolph-the-red-nosed-reindeer/sound-off.webp`,
    singalongNotePage: RUDOLPH_SINGALONG_NOTE_PAGE,
    singalongNoteText: RUDOLPH_SINGALONG_NOTE_TEXT,
    verselessBriefSpreads: [...RUDOLPH_VERSELESS_BRIEF_SPREADS],
    pageHold: { pdfPage: RUDOLPH_PAGE12_HOLD_PDF_PAGE, until: RUDOLPH_PAGE12_HOLD_UNTIL },
  };
}
