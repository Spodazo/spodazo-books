import assert from "node:assert/strict";
import test from "node:test";
import { ECHOES_SONGBOOK_SHA256, shouldApplyBundledEchoes } from "./echoes-current-pdf";

test("the rebuilt Echoes songbook replaces an older saved PDF once", () => {
  assert.equal(shouldApplyBundledEchoes("older-hash", false), true);
  assert.equal(shouldApplyBundledEchoes(null, false), true);
  assert.equal(shouldApplyBundledEchoes(ECHOES_SONGBOOK_SHA256, false), false);
  assert.equal(shouldApplyBundledEchoes("a-later-upload", true), false);
});
