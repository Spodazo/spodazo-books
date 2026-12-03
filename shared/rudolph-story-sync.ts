/**
 * Numbered story pages 16–19: last sung word on the page (turn after that note ends).
 * Used with scripts/rudolph-sync-story-cues.mjs against the current MP3.
 */
export const RUDOLPH_STORY_LAST_WORDS: Readonly<Record<number, string>> = {
  16: "light",
  17: "night",
  18: "glows",
  19: "night",
};

/** Current recording: when each last word’s note finishes (seconds). */
export const RUDOLPH_STORY_LAST_WORD_END_AT: Readonly<Partial<Record<number, number>>> = {
  16: 317.8,
  17: 337.8,
  18: 359.8,
  19: 385.8,
};

/** PDF page when numbered story page N first appears (story page N−1 last word has finished). */
export function rudolphTurnToStoryPageFromLastWord(storyPage: number): number | undefined {
  if (storyPage < 2 || storyPage > 19) return undefined;
  const endAt = RUDOLPH_STORY_LAST_WORD_END_AT[storyPage - 1];
  return endAt;
}
