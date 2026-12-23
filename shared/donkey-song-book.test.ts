import assert from "node:assert/strict";
import test from "node:test";
import {
  DONKEY_CHORUS_LAST_LINE_BEGINS,
  DONKEY_MUSIC_START_PDF_PAGE,
  DONKEY_PAGE_HOLDS,
  DONKEY_PREFACE_PDF_PAGE,
  DONKEY_SONG_BACK_COVER_AT,
  DONKEY_SONG_DURATION,
  DONKEY_SONG_FIRST_PDF_PAGE,
  DONKEY_SONG_LAST_PDF_PAGE,
  DONKEY_SONG_PAGE_CUES,
  donkeySingAlongConfig,
  donkeySongCueForPdfPage,
  donkeySongPdfPageForTime,
} from "./donkey-song-book";

test("Donkey sing-along cues cover the opened book through the last chorus", () => {
  assert.equal(DONKEY_SONG_PAGE_CUES.length, DONKEY_SONG_LAST_PDF_PAGE - DONKEY_MUSIC_START_PDF_PAGE + 1);
  for (let i = 1; i < DONKEY_SONG_PAGE_CUES.length; i += 1) {
    assert.ok(DONKEY_SONG_PAGE_CUES[i]! > DONKEY_SONG_PAGE_CUES[i - 1]!);
  }
  assert.equal(donkeySongCueForPdfPage(DONKEY_MUSIC_START_PDF_PAGE), 0);
  assert.equal(donkeySongCueForPdfPage(DONKEY_SONG_FIRST_PDF_PAGE), 15.6);
  assert.equal(donkeySongCueForPdfPage(11), 89.32);
  assert.equal(donkeySongCueForPdfPage(12), DONKEY_CHORUS_LAST_LINE_BEGINS[11]);
  assert.equal(donkeySongCueForPdfPage(20), DONKEY_CHORUS_LAST_LINE_BEGINS[19]);
  assert.equal(donkeySongCueForPdfPage(22), 335.4);
  assert.equal(donkeySongCueForPdfPage(27), DONKEY_CHORUS_LAST_LINE_BEGINS[26]);
  assert.equal(donkeySongCueForPdfPage(28), 408.35);
});

test("the preface holds the longest part of the introduction", () => {
  const dwell = (pdfPage: number) => {
    const start = donkeySongCueForPdfPage(pdfPage);
    const next = donkeySongCueForPdfPage(pdfPage + 1);
    assert.equal(typeof start, "number");
    assert.equal(typeof next, "number");
    return (next as number) - (start as number);
  };
  const preface = dwell(DONKEY_PREFACE_PDF_PAGE);
  for (let page = DONKEY_MUSIC_START_PDF_PAGE; page < DONKEY_PREFACE_PDF_PAGE; page += 1) {
    assert.ok(preface > dwell(page));
  }
});

test("Donkey sing-along follows the recording through the outro", () => {
  assert.equal(donkeySongPdfPageForTime(0), DONKEY_MUSIC_START_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(8), DONKEY_PREFACE_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(15.8), DONKEY_SONG_FIRST_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(90), 11);
  assert.equal(donkeySongPdfPageForTime(122.5), 11);
  assert.equal(donkeySongPdfPageForTime(123.2), 12);
  assert.equal(donkeySongPdfPageForTime(200), 15);
  assert.equal(donkeySongPdfPageForTime(213.1), 16);
  assert.equal(donkeySongPdfPageForTime(270), 19);
  assert.equal(donkeySongPdfPageForTime(285.4), 20);
  assert.equal(donkeySongPdfPageForTime(320), 21);
  assert.equal(donkeySongPdfPageForTime(335.6), 22);
  assert.equal(donkeySongPdfPageForTime(337.3), 23);
  assert.equal(donkeySongPdfPageForTime(380), 26);
  assert.equal(donkeySongPdfPageForTime(390.4), 27);
  assert.equal(donkeySongPdfPageForTime(410), DONKEY_SONG_LAST_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(440), DONKEY_SONG_LAST_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(DONKEY_SONG_DURATION), 29);
  assert.equal(donkeySongPdfPageForTime(DONKEY_SONG_BACK_COVER_AT), 32);
  assert.equal(donkeySingAlongConfig("/").firstPage, DONKEY_MUSIC_START_PDF_PAGE);
  assert.equal(donkeySingAlongConfig("/").pageHolds.length, DONKEY_PAGE_HOLDS.length);
});
