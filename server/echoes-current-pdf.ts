import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { localPdfPath } from "./media";
import { dataDir, pdfsDir } from "./paths";
import { ensureMobileEdition } from "./mobile-songbook";
import { applyReplacementPdf, enqueuePdfReplace } from "./replace-book-pdf";
import type { BookStore } from "./storage";

/** Echoes of Storms songbook rebuilt from the live album at the 190 × 228 mm leaf. */
export const ECHOES_SONGBOOK_SHA256 = "1a706b49414b4852e1de9d817f71dde8b7a476b335b6cba21977e9924319c4c9";
export const ECHOES_MOBILE_SHA256 = "a94ea1a3810d3dd0cc70b258dda848101caf402912b424bad7ee4bdac0a20ea0";

export function bundledEchoesPdfPath(): string {
  return path.resolve(process.cwd(), "media/pdfs/echoes-of-storms-songbook.pdf");
}

function markerPath(): string {
  return path.join(dataDir(), `echoes-pdf-${ECHOES_SONGBOOK_SHA256.slice(0, 12)}.applied`);
}

function fileSha256(filePath: string): string {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

/**
 * Apply the rebuilt songbook once. A later upload (marker already written, file hash different)
 * is left alone. The same file is skipped.
 */
export function shouldApplyBundledEchoes(currentSha: string | null, markerExists: boolean): boolean {
  if (currentSha === ECHOES_SONGBOOK_SHA256) return false;
  if (markerExists) return false;
  return true;
}

/** Put the revised album songbook on the live Echoes book. */
export async function ensureEchoesCurrentPdf(store: BookStore): Promise<void> {
  const bundled = bundledEchoesPdfPath();
  if (!fs.existsSync(bundled)) return;
  const book = await store.getBookBySlug("echoes-of-storms-songbook");
  if (!book) return;
  await ensureMobileEdition("echoes-of-storms-songbook", "echoes-of-storms-songbook-mobile.pdf", ECHOES_MOBILE_SHA256);
  const currentPath = book.pdf ? localPdfPath(book.pdf) : null;
  const currentSha = currentPath && fs.existsSync(currentPath) ? fileSha256(currentPath) : null;
  const marker = markerPath();
  if (!shouldApplyBundledEchoes(currentSha, fs.existsSync(marker))) return;

  const destName = `echoes-songbook-${ECHOES_SONGBOOK_SHA256.slice(0, 12)}.pdf`;
  const dest = path.join(pdfsDir(), destName);
  await fs.promises.mkdir(pdfsDir(), { recursive: true });
  if (!fs.existsSync(dest) || fileSha256(dest) !== ECHOES_SONGBOOK_SHA256) {
    await fs.promises.copyFile(bundled, dest);
  }
  const revision = `echoes${ECHOES_SONGBOOK_SHA256.slice(0, 8)}`;
  console.log("[catalog] Echoes of Storms songbook is being rebuilt from the revised album.");
  enqueuePdfReplace(book.id, async () => {
    const saved = await applyReplacementPdf(store, book.id, dest, "Echoes-of-Storms-Songbook.pdf", revision);
    await fs.promises.mkdir(dataDir(), { recursive: true });
    await fs.promises.writeFile(marker, `${saved.pdf}\n`);
    console.log(`[catalog] Echoes of Storms is now ${saved.pageCount} pages from the revised album`);
  });
}
