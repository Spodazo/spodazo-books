import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { DONKEY_PDF_ASSET, DONKEY_SLUG, DONKEY_TITLE } from "../shared/donkey";
import { localPdfPath } from "./media";
import { dataDir, pdfsDir } from "./paths";
import { applyReplacementPdf } from "./replace-book-pdf";
import type { BookStore } from "./storage";

/** Bundled Donkey PDF, rebuilt from the Desktop flip book. */
export const DONKEY_PDF_SHA256 = "f52a050aa2e18e1d57227d25812b02bc57e95806d6ee07323dd2e3cf60730461";

export function bundledDonkeyPdfPath(): string {
  return path.resolve(process.cwd(), "media/pdfs", DONKEY_PDF_ASSET);
}

function markerPath(): string {
  return path.join(dataDir(), `donkey-pdf-${DONKEY_PDF_SHA256.slice(0, 12)}.applied`);
}

export function fileSha256(filePath: string): string {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

export function shouldApplyBundledDonkey(currentSha: string | null, markerExists: boolean): boolean {
  if (currentSha === DONKEY_PDF_SHA256) return false;
  if (markerExists) return false;
  return true;
}

/** Put the bundled Donkey PDF on the live book once. */
export async function ensureDonkeyCurrentPdf(store: BookStore): Promise<void> {
  const bundled = bundledDonkeyPdfPath();
  if (!fs.existsSync(bundled)) return;
  const list = await store.listBooks();
  const item = list.find((book) => book.slug === DONKEY_SLUG);
  if (!item) return;
  const book = await store.getBookById(item.id);
  if (!book) return;
  const currentPath = book.pdf ? localPdfPath(book.pdf) : null;
  const currentSha = currentPath && fs.existsSync(currentPath) ? fileSha256(currentPath) : null;
  const marker = markerPath();
  if (!shouldApplyBundledDonkey(currentSha, fs.existsSync(marker))) return;

  const destName = `donkey-${DONKEY_PDF_SHA256.slice(0, 12)}.pdf`;
  const dest = path.join(pdfsDir(), destName);
  await fs.promises.mkdir(pdfsDir(), { recursive: true });
  if (!fs.existsSync(dest) || fileSha256(dest) !== DONKEY_PDF_SHA256) {
    await fs.promises.copyFile(bundled, dest);
  }
  const revision = `dky${DONKEY_PDF_SHA256.slice(0, 8)}`;
  console.log("[catalog] Donkey PDF was not the saved PDF. Rendering that upload onto the book.");
  const saved = await applyReplacementPdf(store, book.id, dest, `${DONKEY_TITLE}.pdf`, revision);
  await fs.promises.mkdir(dataDir(), { recursive: true });
  await fs.promises.writeFile(marker, `${saved.pdf}\n`);
  console.log(`[catalog] Donkey is now ${saved.pageCount} pages from the bundled PDF`);
}
