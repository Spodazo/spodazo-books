import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { DONKEY_SLUG } from "../shared/donkey";
import { ensureDonkeyCatalog } from "./donkey-catalog";
import { DONKEY_PDF_SHA256, shouldApplyBundledDonkey } from "./donkey-current-pdf";
import { JsonBookStore, resetStoreForTests } from "./storage";

test("ensureDonkeyCatalog creates the book once", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spodazo-donkey-"));
  process.env.BOOKS_DATA_DIR = dir;
  resetStoreForTests();

  const store = new JsonBookStore();
  await ensureDonkeyCatalog(store);
  await ensureDonkeyCatalog(store);

  const book = await store.getBookBySlug(DONKEY_SLUG);
  assert.ok(book);
  assert.equal(book.title, "A Donkey Nobody Wanted");
  assert.equal(book.pages.length, 32);
  assert.equal(book.pages[0]?.kind, "facsimile");
  assert.equal(book.pdf, "a-donkey-nobody-wanted.pdf");
  assert.equal(book.pages[1]?.imageAsset, "donkey-p-02.jpg");
  assert.equal(book.pages[21]?.imageAsset, "donkey-p-22.jpg");
  assert.equal((await store.listBooks()).filter((item) => item.slug === DONKEY_SLUG).length, 1);

  delete process.env.BOOKS_DATA_DIR;
  resetStoreForTests();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the bundled Donkey PDF replaces an older saved PDF once", () => {
  assert.equal(shouldApplyBundledDonkey("older-hash", false), true);
  assert.equal(shouldApplyBundledDonkey(null, false), true);
  assert.equal(shouldApplyBundledDonkey(DONKEY_PDF_SHA256, false), false);
  assert.equal(shouldApplyBundledDonkey("a-later-upload", true), false);
});
