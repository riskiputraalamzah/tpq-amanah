import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { squash, has } from "./helpers/sourceText.js";
import { sameName } from "../src/utils/nameMatch.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = (p) => fs.readFileSync(path.join(here, "..", p), "utf8");
const read = (p) => squash(raw(p));

test("name match: the same rule as the backend", async () => {
  assert.equal(sameName("Alhamdani", "Muhammad Harun Al Fatich"), false);
  assert.equal(sameName("Fatich", "Muhammad Harun Al Fatich"), true);
  assert.equal(sameName("Alfatich", "Muhammad Al Fatich"), true);
  // the backend is a separate repo: compared only where it sits next to this one
  if (!fs.existsSync(path.join(here, "../../backend/src/utils/name_match.js"))) return;
  const { createRequire } = await import("node:module");
  const back = createRequire(import.meta.url)("../../backend/src/utils/name_match.js");
  for (const [a, b] of [["Alhamdani", "Al Fatich"], ["Kenzei", "Kenzie Arka"], ["Siti Aminah", "Budi"], ["Rizqi", "Rizki Putra"], ["", "Budi"]]) assert.equal(sameName(a, b), back.sameName(a, b), `${a} / ${b}`);
});

test("linking: names compared before a request is approved; renaming the santri is off until asked for", () => {
  const v = read("src/views/dashboard/admin/AdminWaliView.vue");
  assert.ok(has(v, "if (approve && !(await confirmLink(q))) return"));
  assert.ok(has(v, "confirmName: approve"));
  assert.ok(has(v, "const syncName = ref(false)"));
  assert.ok(!has(v, "syncName.value = true"));
  assert.ok(has(v, "confirmName: veryDifferent"));
  assert.ok(has(v, "{ approve, syncName: !!newName }"));
});

test("unlinking asks why, and what happens to the form of the wrong family", () => {
  const s = read("src/components/santri/UnlinkWaliSheet.vue");
  assert.ok(has(s, "label: 'Salah orang'"));
  assert.ok(has(s, "label: 'Ganti nomor'"));
  assert.ok(has(s, "/guardians/${id}/${props.guardian.waliId}/unlink"));
  assert.ok(has(s, "/profile/clear"));
  const v = read("src/views/dashboard/admin/AdminWaliView.vue");
  assert.ok(has(v, "openUnlink('clear', review)"));
  assert.ok(has(v, "openUnlink('dispute', detailRow, d)"));
  assert.ok(has(v, "/profile/restore"));
  assert.ok(has(v, "/name-ok"));
});

test("wali: Bukan anak saya from the card and the kabar alfa, and it can be taken back", () => {
  assert.ok(has(read("src/router/index.js"), `path: "bukan-anak/:santriId"`));
  assert.ok(has(read("src/views/wali/WaliHome.vue"), "`/wali/bukan-anak/${s.santriId}`"));
  const p = read("src/views/wali/WaliNotMine.vue");
  assert.ok(has(p, "api.post(`/wali/santri/${id.value}/not-mine`"));
  assert.ok(has(p, "api.delete(`/wali/santri/${id.value}/not-mine`)"));
});
