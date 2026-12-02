import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createBusyTracker, holdsOpen, CLOSE_AFTER_MS, MAX_BUSY_MS } from "../src/utils/busyRules.js";

test("a pop-up is busy from the write to its answer; writes outside a pop-up hold nothing", () => {
  let t = 0;
  const busy = createBusyTracker({ now: () => t });
  assert.equal(busy.busyFor("a"), null);
  const one = busy.start("a");
  const two = busy.start("a");
  t = 500;
  assert.equal(busy.busyFor("a"), 500);
  assert.equal(busy.busyFor("b"), null, "another pop-up is free");
  busy.end(one);
  assert.equal(busy.busyFor("a"), 500, "the second is still on its way");
  busy.end(two);
  assert.equal(busy.busyFor("a"), null);
  assert.equal(busy.start(null), 0);
  assert.deepEqual(busy.roots(), []);
});

test("nobody gets stuck: × works again after a while, an answer that never comes is let go, a closed pop-up too", () => {
  assert.equal(holdsOpen(null, "outside"), false);
  assert.equal(holdsOpen(100, "outside"), true);
  assert.equal(holdsOpen(100, "button"), true);
  assert.equal(holdsOpen(CLOSE_AFTER_MS, "button"), false);
  assert.equal(holdsOpen(CLOSE_AFTER_MS, "outside"), true);
  let t = 0;
  let open = true;
  const busy = createBusyTracker({ now: () => t, alive: () => open });
  busy.start("a");
  t = MAX_BUSY_MS + 1;
  assert.equal(busy.busyFor("a"), null);
  busy.start("a");
  open = false;
  assert.deepEqual(busy.roots(), []);
});

test("the guard covers every write of the app; autosaves are marked as background", () => {
  const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const guard = read("utils/draftGuard.js");
  assert.match(guard, /api\.interceptors\.request\.use/);
  assert.match(guard, /config\.background\) return config/);
  assert.equal((guard.match(/busy\.end\((response\.config|error\?\.config)\?\.busyToken\)/g) || []).length, 2, "ended on success and on failure");
  assert.match(read("composables/useKpsDay.js"), /op\.body, \{ background: true \}/);
  assert.match(read("views/dashboard/guru/AbsenSantriView.vue"), /\{ background: true \}/);
});
