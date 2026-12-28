import { usesStaticBundledFlipbook } from "./bundled-flipbooks";
import { isOneLeafPdfPage } from "./page-layout";
import { facsimilePageLinks } from "./pdf-index-links";
import { usesStoryPageSize } from "./reader-pages";

export { facsimilePageLinks } from "./pdf-index-links";

/** A4 portrait height/width — same leaf ratio as Be Thou My Vision. */
export const FACSIMILE_A4_RATIO = 842.16 / 595.44;

/** Rudolph, Donkey, Restored, and Echoes of Storms: 228 ÷ 190. */
export const FACSIMILE_STORY_RATIO = 228 / 190;

export function facsimilePageRatio(book: { slug?: string | null; title?: string | null }): number {
  return usesStoryPageSize(book) ? FACSIMILE_STORY_RATIO : FACSIMILE_A4_RATIO;
}

export const FLIPBOOK_NAVY = {
  ground: "#021b3f",
  groundEdge: "#000d24",
  paper: "#022a58",
  gold: "#f1c27d",
} as const;

const STORY_DESK_DEFAULTS = new Set(["#bd9a61", "#efdda6", "#f0dfb3", "#203b2a"]);

function hexColor(raw?: string | null): string {
  const value = String(raw || "").trim().toLowerCase();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(value) ? value : "";
}

function isStoryDeskDefault(color?: string | null): boolean {
  return !hexColor(color) || STORY_DESK_DEFAULTS.has(hexColor(color));
}

export function isFacsimileFlipbookListItem(book: {
  slug?: string;
  pdf?: string;
  pdfUrl?: string;
  pages?: Array<{ imageAsset?: string; fullPageAsset?: string; imageUrl?: string; fullPageUrl?: string }>;
}): boolean {
  if (usesStaticBundledFlipbook(book)) return false;
  return Boolean(String(book.pdfUrl || book.pdf || "").trim());
}

/** Uploaded PDF books use the Be Thou My Vision engine; bundled static books keep their own HTML. */
export function shouldUseFacsimileFlipbook(book: {
  slug?: string;
  pdf?: string;
  pdfUrl?: string;
  pages?: Array<{ kind?: string; imageAsset?: string; fullPageAsset?: string }>;
}): boolean {
  if (!isFacsimileFlipbookListItem(book)) return false;
  const pages = book.pages;
  if (!pages?.length) return true;
  return pages.every((page) =>
    page.kind === "facsimile" &&
    isOneLeafPdfPage({
      kind: "facsimile",
      imageAsset: page.imageAsset || "",
      fullPageAsset: page.fullPageAsset || "",
    }),
  );
}

/**
 * Cover on the right, then paired leaves.
 * An even book ends with the back cover alone.
 * An odd book sets the back cover opposite the last page. A hidden blank there
 * has no leaf to turn, so the book stops before the back cover.
 */
export function facsimileSpreads(pageCount: number): [number, number][] {
  const n = Math.max(0, Math.floor(Number(pageCount) || 0));
  if (n < 1) return [];
  const spreads: [number, number][] = [[0, 1]];
  if (n === 1) return spreads;
  const lastPairStart = n % 2 === 1 ? n - 1 : n;
  for (let i = 2; i < lastPairStart; i += 2) {
    spreads.push([i, i + 1]);
  }
  if (n % 2 === 1) spreads.push([n - 1, n]);
  else spreads.push([0, n]);
  return spreads;
}

export function facsimileFlipbookTheme(book: {
  spreadBackground?: string;
  pageBackground?: string;
  textColor?: string;
}): { ground: string; groundEdge: string; paper: string; gold: string } {
  return {
    ground: isStoryDeskDefault(book.spreadBackground) ? FLIPBOOK_NAVY.ground : hexColor(book.spreadBackground),
    groundEdge: FLIPBOOK_NAVY.groundEdge,
    paper: isStoryDeskDefault(book.pageBackground) ? FLIPBOOK_NAVY.paper : hexColor(book.pageBackground),
    gold: isStoryDeskDefault(book.textColor) ? FLIPBOOK_NAVY.gold : hexColor(book.textColor),
  };
}

export function facsimilePageUrls(pages: Array<{ fullPageUrl?: string; imageUrl?: string }>): string[] {
  return pages
    .map((page) => String(page.fullPageUrl || page.imageUrl || "").trim())
    .filter(Boolean);
}
