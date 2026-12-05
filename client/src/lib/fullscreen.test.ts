import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the shelf button uses the browser fullscreen API, and the app does not enter it on its own", async () => {
  const app = await readFile(new URL("../App.tsx", import.meta.url), "utf8");
  const book = await readFile(new URL("../pages/Book.tsx", import.meta.url), "utf8");
  const button = await readFile(new URL("../components/FullScreenButton.tsx", import.meta.url), "utf8");
  const html = await readFile(new URL("../../index.html", import.meta.url), "utf8");
  assert.match(app, /FullScreenButton/);
  assert.match(button, /enterFullscreen/);
  assert.match(book, /allow="fullscreen"/);
  assert.doesNotMatch(book, /spodazoFullscreen/);
  assert.doesNotMatch(html, /fullscreen-default\.js/);
});
