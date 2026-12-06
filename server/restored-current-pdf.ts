import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { localPdfPath } from "./media";
import { dataDir, pdfsDir } from "./paths";
import { ensureMobileEdition } from "./mobile-songbook";
import { applyReplacementPdf, enqueuePdfReplace } from "./replace-book-pdf";
import type { BookStore } from "./storage";

/** Restored songbook, rebuilt from the album that used to be called Be Thou My Vision. */
export const RESTORED_SONGBOOK_SHA256 = "83836e409df0a3a1778b4407de1053d689cd051644155e53ec2dd21001f2255a";
export const RESTORED_MOBILE_SHA256 = "7be08a336036d394b4ea31f4e1eaef834970b248b5a26dbb9c7e4fd8d9beb1b5";

const BOOK_SLUG = "Be-Thou-My-Vision";

export function bundledRestoredPdfPath(): string {
  return path.resolve(process.cwd(), "media/pdfs/restored-songbook.pdf");
}

function markerPath(): string {
  return path.join(dataDir(), `restored-pdf-${RESTORED_SONGBOOK_SHA256.slice(0, 12)}.applied`);
}

function fileSha256(filePath: string): string {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

export function shouldApplyBundledRestored(currentSha: string | null, markerExists: boolean): boolean {
  if (currentSha === RESTORED_SONGBOOK_SHA256) return false;
  if (markerExists) return false;
  return true;
}

/** Rename the old Be Thou My Vision book and put the Restored album pages on it. */
export async function ensureRestoredCurrentPdf(store: BookStore): Promise<void> {
  const book = await store.getBookBySlug(BOOK_SLUG);
  if (!book) return;
  await ensureMobileEdition(BOOK_SLUG, "restored-songbook-mobile.pdf", RESTORED_MOBILE_SHA256);
  if (book.title !== "Restored" || book.tagline !== "Songs of contemplation and adoration") {
    await store.updateBook(book.id, {
      title: "Restored",
      tagline: "Songs of contemplation and adoration",
      author: "Brody Kinloch, with the Eden Blue Collective",
    });
  }

  const bundled = bundledRestoredPdfPath();
  if (!fs.existsSync(bundled)) return;
  const currentPath = book.pdf ? localPdfPath(book.pdf) : null;
  const currentSha = currentPath && fs.existsSync(currentPath) ? fileSha256(currentPath) : null;
  const marker = markerPath();
  if (!shouldApplyBundledRestored(currentSha, fs.existsSync(marker))) return;

  const destName = `restored-songbook-${RESTORED_SONGBOOK_SHA256.slice(0, 12)}.pdf`;
  const dest = path.join(pdfsDir(), destName);
  await fs.promises.mkdir(pdfsDir(), { recursive: true });
  if (!fs.existsSync(dest) || fileSha256(dest) !== RESTORED_SONGBOOK_SHA256) {
    await fs.promises.copyFile(bundled, dest);
  }
  const revision = `restored${RESTORED_SONGBOOK_SHA256.slice(0, 8)}`;
  console.log("[catalog] Restored songbook is being built from the album.");
  enqueuePdfReplace(book.id, async () => {
    const saved = await applyReplacementPdf(store, book.id, dest, "Restored-Songbook.pdf", revision);
    await store.updateBook(saved.id, {
      title: "Restored",
      tagline: "Songs of contemplation and adoration",
      author: "Brody Kinloch, with the Eden Blue Collective",
    });
    await fs.promises.mkdir(dataDir(), { recursive: true });
    await fs.promises.writeFile(marker, `${saved.pdf}\n`);
    console.log(`[catalog] Restored is now ${saved.pageCount} pages from the album`);
  });
}
