import assert from "node:assert/strict";
import test from "node:test";
import {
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
  assert.equal(donkeySongCueForPdfPage(DONKEY_SONG_FIRST_PDF_PAGE), 15.76);
  assert.equal(donkeySongCueForPdfPage(11), 89.32);
  assert.equal(donkeySongCueForPdfPage(12), 128.6);
  assert.equal(donkeySongCueForPdfPage(20), 290.32);
  assert.equal(donkeySongCueForPdfPage(22), 337.12);
  assert.equal(donkeySongCueForPdfPage(26), 393.64);
  assert.equal(donkeySongCueForPdfPage(27), 408.35);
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
  assert.equal(donkeySongPdfPageForTime(127.7), 12);
  assert.equal(donkeySongPdfPageForTime(200), 15);
  assert.equal(donkeySongPdfPageForTime(215.4), 16);
  assert.equal(donkeySongPdfPageForTime(270), 19);
  assert.equal(donkeySongPdfPageForTime(289.4), 20);
  assert.equal(donkeySongPdfPageForTime(320), 21);
  assert.equal(donkeySongPdfPageForTime(336.2), 22);
  assert.equal(donkeySongPdfPageForTime(351.1), 24);
  assert.equal(donkeySongPdfPageForTime(380), 25);
  assert.equal(donkeySongPdfPageForTime(392.7), 26);
  assert.equal(donkeySongPdfPageForTime(410), DONKEY_SONG_LAST_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(440), DONKEY_SONG_LAST_PDF_PAGE);
  assert.equal(donkeySongPdfPageForTime(DONKEY_SONG_DURATION), 28);
  assert.equal(donkeySongPdfPageForTime(DONKEY_SONG_BACK_COVER_AT), 32);
  assert.equal(donkeySingAlongConfig("/").firstPage, DONKEY_MUSIC_START_PDF_PAGE);
  assert.equal(donkeySingAlongConfig("/").pageHolds.length, DONKEY_PAGE_HOLDS.length);
});
