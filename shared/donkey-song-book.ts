/** A Donkey Nobody Wanted sing-along (32 leaves). Music starts when the book opens. */
export const DONKEY_SONG_AUDIO_ASSET = "a-donkey-nobody-wanted.mp3";
export const DONKEY_SONG_AUDIO_URL = `/media/audio/${DONKEY_SONG_AUDIO_ASSET}?v=20261223b`;

export const DONKEY_PDF_PAGE_COUNT = 32;
/** Music begins on the inside cover (PDF page 2), as the cover turns. */
export const DONKEY_MUSIC_START_PDF_PAGE = 2;
/** Preface is PDF page 4. It holds the longest share of the introduction. */
export const DONKEY_PREFACE_PDF_PAGE = 4;
/** First story leaf: “So long ago in Nazareth…” */
export const DONKEY_SONG_FIRST_PDF_PAGE = 6;
/** Last chorus is PDF page 28. The song finishes on that page. */
export const DONKEY_SONG_LAST_PDF_PAGE = 28;
/** Chorus leaves. Stay until the last line of the chorus begins. */
export const DONKEY_CHORUS_PDF_PAGES = [11, 19, 26, 28] as const;
export const DONKEY_CHORUS_LAST_LINE_BEGINS: Readonly<Record<number, number>> = {
  11: 123.07,
  19: 285.29,
  26: 390.24,
  28: 427.8,
};

/** “THE END” is the first leaf after the last sung page. */
export const DONKEY_SONG_OUTRO_FIRST_PDF_PAGE = DONKEY_SONG_LAST_PDF_PAGE + 1;
export const DONKEY_ABOUT_PDF_PAGE = 30;
export const DONKEY_BLANK_OUTRO_PDF_PAGE = 31;
export const DONKEY_BACK_COVER_PDF_PAGE = 32;
export const DONKEY_THE_END_HOLD = 4;
export const DONKEY_ABOUT_HOLD = 8;
export const DONKEY_BLANK_HOLD = 3;

/**
 * Seconds when each PDF page from the inside cover (2) through the last chorus leaf (28) should appear.
 * The introduction holds longest on the preface. The first verse arrives with the singing.
 * Chorus pages stay until the last line of the chorus begins.
 */
export const DONKEY_SONG_PAGE_CUES: readonly number[] = [
  0, // 2 sing-along inside cover
  2.4, // 3 title
  4.8, // 4 preface
  12.2, // 5 The Donkey’s Cross
  15.6, // 6 So long ago in Nazareth
  44.18, // 7 Mary and the donkey
  49.52, // 8 But then they came
  55.87, // 9 Sold through the years
  63.56, // 10 Then on a day
  89.32, // 11 tied up, then first chorus
  123.07, // 12 after chorus last line begins
  148.96, // 13 Then Joseph saw me
  156.56, // 14 God’s carpenter
  184.28, // 15 He paid in full
  212.96, // 16 reunion picture, chorus last line begins
  216.32, // 17 When Mary saw me
  236.6, // 18 celebration picture
  237.44, // 19 They laughed, then chorus
  285.29, // 20 With food and rest, after chorus last line begins
  318.52, // 21 Joseph placed Mary
  335.4, // 22 blank, after the journey verse
  337.12, // 23 A humble stable
  350.2, // 24 nativity picture
  350.8, // 25 My tears ran down
  372.92, // 26 chorus
  390.24, // 27 Now I am old, chorus last line begins
  408.35, // 28 last chorus
];

/** Seconds when the last sung words of the last chorus finish. */
export const DONKEY_SONG_LAST_WORD_AT = 433.56;
/** Recorded length of a-donkey-nobody-wanted.mp3 (seconds). */
export const DONKEY_SONG_DURATION = 452.42;

export const DONKEY_SONG_THE_END_AT = DONKEY_SONG_DURATION;
export const DONKEY_SONG_ABOUT_AT = DONKEY_SONG_THE_END_AT + DONKEY_THE_END_HOLD;
export const DONKEY_SONG_BLANK_AT = DONKEY_SONG_ABOUT_AT + DONKEY_ABOUT_HOLD;
export const DONKEY_SONG_BACK_COVER_AT = DONKEY_SONG_BLANK_AT + DONKEY_BLANK_HOLD;

export const DONKEY_SONG_OUTRO_CUES: readonly [number, number][] = [
  [DONKEY_SONG_THE_END_AT, DONKEY_SONG_OUTRO_FIRST_PDF_PAGE],
  [DONKEY_SONG_ABOUT_AT, DONKEY_ABOUT_PDF_PAGE],
  [DONKEY_SONG_BLANK_AT, DONKEY_BLANK_OUTRO_PDF_PAGE],
  [DONKEY_SONG_BACK_COVER_AT, DONKEY_BACK_COVER_PDF_PAGE],
];

export const DONKEY_PAGE_HOLDS: readonly { pdfPage: number; until: number }[] = [
  { pdfPage: 11, until: DONKEY_CHORUS_LAST_LINE_BEGINS[11]! },
  { pdfPage: 15, until: 212.96 },
  { pdfPage: 19, until: DONKEY_CHORUS_LAST_LINE_BEGINS[19]! },
  { pdfPage: 21, until: 335.4 },
  { pdfPage: 26, until: DONKEY_CHORUS_LAST_LINE_BEGINS[26]! },
  { pdfPage: 28, until: DONKEY_SONG_DURATION },
];

export function donkeySongCueForPdfPage(pdfPage: number): number | undefined {
  if (pdfPage < DONKEY_MUSIC_START_PDF_PAGE || pdfPage > DONKEY_SONG_LAST_PDF_PAGE) return undefined;
  return DONKEY_SONG_PAGE_CUES[pdfPage - DONKEY_MUSIC_START_PDF_PAGE];
}

export function donkeySongPdfPageForTime(seconds: number): number {
  let best = 0;
  for (let page = DONKEY_MUSIC_START_PDF_PAGE; page <= DONKEY_SONG_LAST_PDF_PAGE; page += 1) {
    const cue = donkeySongCueForPdfPage(page);
    if (cue == null) continue;
    const lead = page === DONKEY_SONG_LAST_PDF_PAGE ? 0 : 0.35;
    if (seconds + lead >= cue) best = page;
  }
  for (const hold of DONKEY_PAGE_HOLDS) {
    if (best > hold.pdfPage && seconds < hold.until) best = hold.pdfPage;
  }
  for (const [at, page] of DONKEY_SONG_OUTRO_CUES) {
    if (seconds >= at) best = Math.max(best, page);
  }
  return best;
}

export type DonkeyVerselessBriefSpread = {
  left: number;
  right: number;
  dwellMs: number;
  startAfterPdfPage?: number;
};

export type DonkeySingAlongConfig = {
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
  verselessBriefSpreads: DonkeyVerselessBriefSpread[];
  pageHold: { pdfPage: number; until: number };
  pageHolds: { pdfPage: number; until: number }[];
};

export function donkeySingAlongConfig(baseUrl = "/"): DonkeySingAlongConfig {
  const root = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return {
    audio: DONKEY_SONG_AUDIO_URL,
    firstPage: DONKEY_MUSIC_START_PDF_PAGE,
    endPage: DONKEY_SONG_LAST_PDF_PAGE,
    outroFirstPage: DONKEY_SONG_OUTRO_FIRST_PDF_PAGE,
    lastWordAt: DONKEY_SONG_LAST_WORD_AT,
    duration: DONKEY_SONG_DURATION,
    cues: [...DONKEY_SONG_PAGE_CUES],
    outroCues: [...DONKEY_SONG_OUTRO_CUES],
    soundOnUrl: `${root}flipbooks/rudolph-the-red-nosed-reindeer/sound-on.webp`,
    soundOffUrl: `${root}flipbooks/rudolph-the-red-nosed-reindeer/sound-off.webp`,
    singalongNotePage: 2,
    singalongNoteText: "",
    verselessBriefSpreads: [],
    pageHold: { pdfPage: 28, until: DONKEY_SONG_DURATION },
    pageHolds: [...DONKEY_PAGE_HOLDS],
  };
}
