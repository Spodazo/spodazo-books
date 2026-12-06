import fs from "fs";
import path from "path";
import type { BookPage } from "../shared/types";
import { dataDir } from "./paths";
import { importPdfOnServer } from "./pdf-import";

/** Phone-sized edition for Echoes of Storms and Restored. Rudolph has none. */
export function bundledMobilePdfPath(fileName: string): string {
  return path.resolve(process.cwd(), "media/pdfs", fileName);
}

function markerPath(slug: string, sha: string): string {
  return path.join(dataDir(), `mobile-${slug}-${sha.slice(0, 12)}.json`);
}

export async function ensureMobileEdition(slug: string, fileName: string, sha: string): Promise<void> {
  const bundled = bundledMobilePdfPath(fileName);
  if (!fs.existsSync(bundled)) return;
  const marker = markerPath(slug, sha);
  if (fs.existsSync(marker)) return;
  console.log(`[catalog] ${slug} phone edition is being prepared.`);
  const imported = await importPdfOnServer(bundled, fileName, undefined, `m${sha.slice(0, 8)}`);
  await fs.promises.mkdir(dataDir(), { recursive: true });
  for (const entry of await fs.promises.readdir(dataDir())) {
    if (entry.startsWith(`mobile-${slug}-`) && entry.endsWith(".json") && entry !== path.basename(marker)) {
      await fs.promises.unlink(path.join(dataDir(), entry));
    }
  }
  await fs.promises.writeFile(marker, JSON.stringify({ sha, pages: imported.book.pages }));
  console.log(`[catalog] ${slug} phone edition has ${imported.book.pages.length} pages`);
}

export function mobilePagesForSlug(slug: string): BookPage[] | null {
  const dir = dataDir();
  if (!fs.existsSync(dir)) return null;
  const name = fs.readdirSync(dir).find((entry) => entry.startsWith(`mobile-${slug}-`) && entry.endsWith(".json"));
  if (!name) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")) as { pages?: BookPage[] };
    return Array.isArray(parsed.pages) && parsed.pages.length ? parsed.pages : null;
  } catch {
    return null;
  }
}
