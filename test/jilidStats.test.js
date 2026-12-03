// The statistics per jilid on the dashboards: they come with the dashboard's own answer, the rest is asked with a button.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { squash, has } from "./helpers/sourceText.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => squash(fs.readFileSync(path.join(here, "..", "src", p), "utf8"));
const stats = read("components/stats/JilidStats.vue");
const often = read("components/stats/OftenAlfa.vue");
const long = read("components/stats/LongAbsent.vue");
const admin = read("views/dashboard/admin/AdminDashboard.vue");
const guru = read("views/dashboard/guru/GuruDashboard.vue");

test("per jilid: two tabs, no request of its own; a jilid leads to its santri", () => {
  assert.ok(!stats.includes("api."), "opening a tab or a jilid costs nothing");
  assert.ok(has(stats, "query: { jilid: j.classId, tampil: j.unlinked ? 'unlinked' : 'all' }"));
  assert.ok(has(stats, "Persen dihitung dari yang tercatat."));
  assert.ok(has(stats, "belum dicatat"));
  assert.ok(has(stats, "santri alfa lebih dari {{ stats.limit }}×"));
});

test("both dashboards: the admin every jilid, a guru their own; nothing breaks with an older backend", () => {
  assert.ok(has(admin, '<JilidStats v-if="d.jilidStats" :stats="d.jilidStats" />'));
  assert.ok(has(admin, "d.value.jilidStats?.total || d.value.attendanceMonth"), "one percentage on the page");
  assert.ok(has(guru, '<JilidStats v-if="d.jilidStats?.jilid.length"'));
  assert.ok(has(admin, 'url="/admin-dashboard/lama-tidak-masuk"') && has(guru, 'url="/guru-dashboard/lama-tidak-masuk"'));
});

test("Hubungi wali opens WhatsApp on the phone, the app sends nothing; lama tidak masuk only when asked", () => {
  assert.ok(has(often, "https://wa.me/") && !often.includes("api."));
  assert.ok(has(often, "Tautkan wali"), "no wali yet: the way to link one");
  assert.ok(!long.includes("onMounted") && has(long, '@click="check"'));
  assert.ok(has(long, "query: { cari: x.name }"));
  assert.ok(has(read("components/SantriManager.vue"), 'typeof route.query.cari === "string"'));
});
