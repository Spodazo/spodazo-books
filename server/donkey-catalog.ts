import {
  DONKEY_AUTHOR,
  DONKEY_COVER_ASSET,
  DONKEY_DATE,
  DONKEY_PAGE_COUNT,
  DONKEY_PDF_ASSET,
  DONKEY_SLUG,
  DONKEY_TAGLINE,
  DONKEY_TITLE,
} from "../shared/donkey";
import type { BookStore } from "./storage";

function donkeyPages() {
  return Array.from({ length: DONKEY_PAGE_COUNT }, (_, index) => {
    const file = `donkey-p-${String(index + 1).padStart(2, "0")}.jpg`;
    return {
      id: `page-${index + 1}`,
      sourcePage: index + 1,
      kind: "facsimile" as const,
      title: `Page ${index + 1}`,
      paragraphs: [],
      imageAsset: file,
      fullPageAsset: file,
      imageUrl: `/media/images/${file}`,
      fullPageUrl: `/media/images/${file}`,
      position: "bottom" as const,
      focalPoint: "50% 50%",
      elements: [],
      background: "",
    };
  });
}

function catalogPayload(sortOrder: number) {
  return {
    slug: DONKEY_SLUG,
    title: DONKEY_TITLE,
    tagline: DONKEY_TAGLINE,
    author: DONKEY_AUTHOR,
    date: DONKEY_DATE,
    cover: DONKEY_COVER_ASSET,
    color: "honey",
    sortOrder,
    hidden: false,
    published: true,
    audience: "children",
    pageTemplate: "one-up",
    characterRender: "scene",
    pageBackground: "#f3ead6",
    pageTexture: "",
    spreadBackground: "#3b2a1c",
    textFont: "Lexend",
    textColor: "#f1c27d",
    pdf: DONKEY_PDF_ASSET,
    pages: donkeyPages(),
    coverLayout: {
      background: "#3b2a1c",
      elements: [
        {
          id: "cover-art",
          type: "image" as const,
          x: 0,
          y: 0,
          w: 100,
          h: 100,
          z: 1,
          imageAsset: DONKEY_COVER_ASSET,
          fit: "contain" as const,
          focusX: 50,
          focusY: 50,
          opacity: 100,
        },
      ],
    },
    titleLayout: { elements: [], background: "" },
    backCoverLayout: { elements: [], background: "" },
    endLayout: { elements: [], background: "" },
  };
}

function catalogEntryReady(book: { pages?: Array<{ kind?: string; imageAsset?: string; fullPageAsset?: string }>; pdf?: string }): boolean {
  const pages = book.pages || [];
  const inside = pages[1];
  const blank = pages[21];
  return (
    Boolean(String(book.pdf || "").trim()) &&
    pages.length === DONKEY_PAGE_COUNT &&
    pages.every((page) => page.kind === "facsimile") &&
    String(inside?.fullPageAsset || inside?.imageAsset || "").endsWith("donkey-p-02.jpg") &&
    String(blank?.fullPageAsset || blank?.imageAsset || "").endsWith("donkey-p-22.jpg")
  );
}

/** Idempotent: add A Donkey Nobody Wanted to the library after deploy. */
export async function ensureDonkeyCatalog(store: BookStore): Promise<void> {
  const existing = await store.getBookBySlug(DONKEY_SLUG);
  if (existing && catalogEntryReady(existing)) return;
  const payload = catalogPayload(existing?.sortOrder ?? (await store.listBooks()).length + 1);
  if (existing) {
    await store.updateBook(existing.id, payload);
    console.log("[catalog] A Donkey Nobody Wanted updated to the bundled flip book");
    return;
  }
  await store.createBook(payload);
  console.log("[catalog] A Donkey Nobody Wanted added to library catalog");
}
