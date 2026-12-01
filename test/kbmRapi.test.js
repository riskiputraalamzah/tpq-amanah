import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ownPlace } from "../src/utils/kpsDrill.js";
import { squash, has } from "./helpers/sourceText.js";

const read = (rel) => squash(fs.readFileSync(new URL(`../src/${rel}`, import.meta.url), "utf8"));

test("KBM on a phone: the labels have their own line, the name is not squeezed", () => {
  const kbm = read("views/dashboard/guru/DailyWorkspace.vue");
  const line = kbm.slice(kbm.indexOf('class="santri-name-line"'), kbm.indexOf('class="santri-flags"'));
  assert.ok(line.length > 0 && !line.includes("pj-check-badge") && !line.includes("titip-badge"));
});

test("the check-again pop-up lists the names instead of one long paragraph", () => {
  const kbm = read("views/dashboard/guru/DailyWorkspace.vue");
  assert.ok(has(kbm, "const names = (list) => list.map((s) => s.name);"));
  assert.ok(has(kbm, "groups,"));
  const host = read("components/DialogHost.vue");
  assert.ok(has(host, 'v-for="(item, index) in group.items"'));
});

test("Lanjut semua: what it does for each child is said before saving", () => {
  const place = { jilid: "6", page: 33 };
  assert.deepEqual(ownPlace({ kind: "jilid", place }), { ok: true, text: "Lanjut: Jilid 6 hal. 33 → 34" });
  assert.equal(ownPlace({ kind: "jilid", place: { jilid: "6", page: 36 } }).text, "Lanjut: Jilid 6 hal. 36, selesai");
  assert.equal(ownPlace({ kind: "quran", place: { surahName: "Al-Mulk", ayatFrom: 5 } }).text, "Lanjut: Al-Mulk ayat 5");
  assert.equal(ownPlace({ kind: "jilid", repeat: true, place }).ok, false);
  assert.equal(ownPlace({ kind: "jilid", test: { result: "ulang" }, place }).text, "Sudah dites hari ini: Ulang");
  assert.equal(ownPlace({ kind: "jilid", place: null }).ok, false);
  const drill = read("components/kps/KpsDrill.vue");
  assert.ok(has(drill, "Lanjut semua yang dicentang"));
  assert.ok(has(drill, "const advance = ref(false)"), "off until the teacher asks");
  assert.ok(has(drill, "...(advance.value ? { advance: true } : {})"));
});
