import { bodyParagraphs } from "./page-layout";
import type { Book, BookPage } from "./types";

export function isWillowBook(book: { slug?: string | null; title?: string | null }): boolean {
  return /willow/i.test(String(book.slug || "")) || /willow/i.test(String(book.title || ""));
}

export function isRudolphBook(book: { slug?: string | null; title?: string | null }): boolean {
  return /rudolph/i.test(String(book.slug || "")) || /rudolph/i.test(String(book.title || ""));
}

export function isDonkeyBook(book: { slug?: string | null; title?: string | null }): boolean {
  return /^donkey$/i.test(String(book.slug || "")) || /donkey nobody wanted/i.test(String(book.title || ""));
}

export function isRestoredBook(book: { slug?: string | null; title?: string | null }): boolean {
  return /be-thou-my-vision/i.test(String(book.slug || "")) || /^restored$/i.test(String(book.title || "").trim());
}

export function isEchoesBook(book: { slug?: string | null; title?: string | null }): boolean {
  return /echoes-of-storms/i.test(String(book.slug || "")) || /echoes of storms/i.test(String(book.title || ""));
}

/** Rudolph, Donkey, Restored, and Echoes of Storms share the 190 × 228 mm leaf. */
export function usesStoryPageSize(book: { slug?: string | null; title?: string | null }): boolean {
  return isRudolphBook(book) || isDonkeyBook(book) || isRestoredBook(book) || isEchoesBook(book);
}

function pageStoryText(page: BookPage): string {
  return [page.title, ...(page.paragraphs || []), ...bodyParagraphs(page.elements || [])]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function isDuplicateTitlePage(book: Pick<Book, "title" | "slug">, page: BookPage, index: number): boolean {
  if (index !== 0) return false;
  if (isWillowBook(book)) return true;
  const title = String(book.title || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (title.length < 6) return false;
  const body = pageStoryText(page);
  if (!body) return false;
  if (body.includes(title)) return true;
  const words = title.split(" ").filter((word) => word.length > 3);
  return words.length > 0 && words.every((word) => body.includes(word));
}

export function visibleStoryPages<T extends Pick<Book, "title" | "slug" | "pages">>(book: T): T["pages"] {
  return book.pages.filter((page, index) => !isDuplicateTitlePage(book, page, index));
}

export function characterUrlFor(book: { slug?: string | null; title?: string | null; characterUrl?: string | null }): string {
  if (book.characterUrl) return book.characterUrl;
  if (isWillowBook(book)) return "/media/images/willow-character.webp";
  if (isRudolphBook(book)) return "/media/images/rudolph-character.webp";
  return "";
}
