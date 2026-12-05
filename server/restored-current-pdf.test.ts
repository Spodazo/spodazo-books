import assert from "node:assert/strict";
import test from "node:test";
import { RESTORED_SONGBOOK_SHA256, shouldApplyBundledRestored } from "./restored-current-pdf";

test("the Restored songbook replaces the older Be Thou My Vision PDF once", () => {
  assert.equal(shouldApplyBundledRestored("older-hash", false), true);
  assert.equal(shouldApplyBundledRestored(null, false), true);
  assert.equal(shouldApplyBundledRestored(RESTORED_SONGBOOK_SHA256, false), false);
  assert.equal(shouldApplyBundledRestored("a-later-upload", true), false);
});
