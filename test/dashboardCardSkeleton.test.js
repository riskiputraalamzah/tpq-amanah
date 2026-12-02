import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

function fakeStorage() {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), data };
}

test("cardMemory: remembers per account whether a Dashboard card came last time", async () => {
  globalThis.localStorage = fakeStorage();
  const { expectCard, rememberCard } = await import("../src/utils/cardMemory.js");
  assert.equal(expectCard("lpj", "g1", true), true, "first visit on this phone: the fallback");
  assert.equal(expectCard("pendaftaran", "g1", false), false);
  rememberCard("lpj", "g1", false);
  rememberCard("pendaftaran", "g1", true);
  assert.equal(expectCard("lpj", "g1", true), false, "no card last time: no skeleton");
  assert.equal(expectCard("pendaftaran", "g1", false), true);
  assert.equal(expectCard("lpj", "g2", true), true, "another account on the same phone has its own memory");

  globalThis.localStorage.setItem("tpq.dashboardCards", "{broken");
  assert.equal(expectCard("lpj", "g1", true), true, "broken storage: the fallback, no crash");
  delete globalThis.localStorage;
  assert.equal(expectCard("lpj", "g1", true), true, "no storage at all");
  rememberCard("lpj", "g1", true); // no throw
});

test("LPJ card and Pendaftar baru hold their place with a skeleton while loading", () => {
  const lpj = read("src/components/LpjStatusCard.vue");
  assert.match(lpj, /v-if="loading && expected" class="lpj-card lpj-skeleton" role="status" aria-busy="true"/);
  assert.match(lpj, /expectCard\('lpj', uid, true\)/);
  assert.match(lpj, /finally \{\s*loading\.value = false\s*rememberCard\('lpj'/);
  assert.match(lpj, /prefers-reduced-motion/);

  const home = read("src/views/dashboard/DashboardHome.vue");
  assert.match(home, /v-if="seesRegistrations && regLoading && regExpected && !newRegistrations" class="reg-alert reg-skeleton"/);
  assert.match(home, /<router-link v-else-if="seesRegistrations && newRegistrations"/);
  assert.match(home, /rememberCard\('pendaftaran', regUid, Number\(newRegistrations\.value\) > 0\)/);
});
