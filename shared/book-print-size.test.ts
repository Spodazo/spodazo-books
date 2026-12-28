import assert from "node:assert/strict";
import test from "node:test";
import { RUDOLPH_SLUG } from "./rudolph";
import {
  bookPrintPageDimensionsMm,
  bookUsesFacsimilePrintPages,
  FACSIMILE_PAGE_WIDTH_MM,
  scaleBookPrintPageDimensionsMm,
  STORY_PAGE_HEIGHT_MM,
  STORY_PAGE_WIDTH_MM,
} from "./book-print-size";
import { FACSIMILE_A4_RATIO, FACSIMILE_STORY_RATIO } from "./facsimile-flipbook";

test("Rudolph, Donkey, Restored, and Echoes print at 190 × 228 mm", () => {
  for (const book of [
    {
      slug: RUDOLPH_SLUG,
      title: "Rudolph",
      pdf: "",
      pdfUrl: "",
      pages: [
        {
          id: "p1",
          kind: "facsimile" as const,
          imageAsset: "p-01.jpg",
          fullPageAsset: "p-01.jpg",
        },
      ],
    },
    { slug: "Donkey", title: "A Donkey Nobody Wanted", pdf: "a.pdf", pdfUrl: "", pages: [] },
    { slug: "Be-Thou-My-Vision", title: "Restored", pdf: "a.pdf", pdfUrl: "", pages: [] },
    { slug: "echoes-of-storms-songbook", title: "Echoes of Storms", pdf: "a.pdf", pdfUrl: "", pages: [] },
  ]) {
    const dims = bookPrintPageDimensionsMm(book);
    assert.equal(dims.widthMm, STORY_PAGE_WIDTH_MM);
    assert.equal(dims.heightMm, STORY_PAGE_HEIGHT_MM);
  }
  const rudolph = {
    slug: RUDOLPH_SLUG,
    title: "Rudolph",
    pdf: "",
    pdfUrl: "",
    pages: [
      {
        id: "p1",
        kind: "facsimile" as const,
        imageAsset: "p-01.jpg",
        fullPageAsset: "p-01.jpg",
      },
    ],
  };
  assert.equal(bookUsesFacsimilePrintPages(rudolph), true);
});

test("other facsimile books stay A4", () => {
  const book = {
    slug: "song-folio",
    title: "Song Folio",
    pdf: "folio.pdf",
    pdfUrl: "/media/pdfs/folio.pdf",
    pages: [
      {
        id: "p1",
        kind: "facsimile" as const,
        imageAsset: "p-01.jpg",
        fullPageAsset: "p-01.jpg",
      },
    ],
  };
  const dims = bookPrintPageDimensionsMm(book);
  assert.equal(dims.widthMm, FACSIMILE_PAGE_WIDTH_MM);
  assert.equal(Math.round(dims.heightMm), Math.round(FACSIMILE_PAGE_WIDTH_MM * FACSIMILE_A4_RATIO));
});

test("layout story books use the standard PDF leaf size in millimeters", () => {
  const book = {
    slug: "Willows-Big-Forest-Adventure",
    title: "Willow",
    pdf: "",
    pdfUrl: "",
    pages: [{ id: "p1", kind: "story" as const, imageAsset: "art.webp", fullPageAsset: "art.webp" }],
  };
  assert.equal(bookUsesFacsimilePrintPages(book), false);
  const dims = bookPrintPageDimensionsMm(book);
  assert.ok(Math.abs(dims.widthMm - 169.3) < 0.2);
  assert.ok(Math.abs(dims.heightMm - 211.7) < 0.2);
});

test("scaleBookPrintPageDimensionsMm keeps the book aspect ratio", () => {
  const book = { slug: RUDOLPH_SLUG, title: "Rudolph", pdf: "", pdfUrl: "", pages: [] };
  const scaled = scaleBookPrintPageDimensionsMm(book, 105);
  assert.equal(scaled.widthMm, 105);
  assert.ok(Math.abs(scaled.heightMm - 105 * FACSIMILE_STORY_RATIO) < 1e-9);
});
