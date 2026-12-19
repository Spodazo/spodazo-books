import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { localPdfPath } from "./media";
import { dataDir, pdfsDir } from "./paths";
import { applyReplacementPdf, enqueuePdfReplace } from "./replace-book-pdf";
import type { BookStore } from "./storage";

/** Revised Rudolph PDF, cropped to the 190 × 228 mm page (28 pages). */
export const RUDOLPH_V4_SHA256 = "5ecacf89c34bf2a3f7085b364b502ba21b30f8de3825d2cf1e1e2630c21b57c9";
/** @deprecated Use RUDOLPH_V4_SHA256 */
export const RUDOLPH_V3_SHA256 = RUDOLPH_V4_SHA256;

export function bundledRudolphPdfPath(): string {
  return path.resolve(process.cwd(), "media/pdfs/rudolph-v4.pdf");
}

function markerPath(): string {
  return path.join(dataDir(), `rudolph-pdf-${RUDOLPH_V4_SHA256.slice(0, 12)}.applied`);
}

export function fileSha256(filePath: string): string {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

/**
 * Apply the bundled v3 once. A later upload (marker already written, file hash different)
 * is left alone. The same v3 file is skipped.
 */
export function shouldApplyBundledRudolph(currentSha: string | null, markerExists: boolean): boolean {
  if (currentSha === RUDOLPH_V4_SHA256) return false;
  if (markerExists) return false;
  return true;
}

/** Put the revised Rudolph PDF on the live book once. */
export async function ensureRudolphCurrentPdf(store: BookStore): Promise<void> {
  const bundled = bundledRudolphPdfPath();
  if (!fs.existsSync(bundled)) return;
  const list = await store.listBooks();
  const item = list.find((book) => /^rudolph$/i.test(book.slug || ""));
  if (!item) return;
  const book = await store.getBookById(item.id);
  if (!book) return;
  const currentPath = book.pdf ? localPdfPath(book.pdf) : null;
  const currentSha = currentPath && fs.existsSync(currentPath) ? fileSha256(currentPath) : null;
  const marker = markerPath();
  if (!shouldApplyBundledRudolph(currentSha, fs.existsSync(marker))) return;

  const destName = `rudolph-v4-${RUDOLPH_V4_SHA256.slice(0, 12)}.pdf`;
  const dest = path.join(pdfsDir(), destName);
  await fs.promises.mkdir(pdfsDir(), { recursive: true });
  if (!fs.existsSync(dest) || fileSha256(dest) !== RUDOLPH_V4_SHA256) {
    await fs.promises.copyFile(bundled, dest);
  }
  const revision = `v4${RUDOLPH_V4_SHA256.slice(0, 8)}`;
  console.log("[catalog] Rudolph revised PDF was not the saved PDF. Rendering that upload onto the book.");
  enqueuePdfReplace(book.id, async () => {
    const saved = await applyReplacementPdf(store, book.id, dest, "Rudolph the Red Nosed Reindeer.pdf", revision);
    await fs.promises.mkdir(dataDir(), { recursive: true });
    await fs.promises.writeFile(marker, `${saved.pdf}\n`);
    console.log(`[catalog] Rudolph is now ${saved.pageCount} pages from the revised PDF`);
  });
}
