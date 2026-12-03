// Data Wali Santri on the phone: what needs doing first, one button per santri, the rest in one sheet with the story.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { squash, has } from "./helpers/sourceText.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = (p) => fs.readFileSync(path.join(here, "..", p), "utf8");
const v = squash(raw("src/views/dashboard/admin/AdminWaliView.vue"));
const line = squash(raw("src/components/wali-data/ProfileTimeline.vue"));

test("opens on what waits; one thing at a time per santri, and only where this person may act", () => {
  assert.ok(has(v, "const tab = ref('todo')"));
  assert.ok(has(v, "const NEED_LABEL = { decide: 'Putuskan', check: 'Periksa', link: 'Tautkan wali', remind: 'Ingatkan' }"));
  assert.ok(has(v, "if (canDecide(r.classId) && (r.profileStatus === 'submitted' || r.hasPendingIdentity)) return as('check')"));
  assert.ok(has(v, "if (!canAct(r.classId)) return null"));
  const order = ["key: 'check', title: 'Menunggu dicek'", "title: 'Pengajuan tautan'", "title: 'Cek tautan'", "title: 'Belum tertaut'", "title: 'Perlu diingatkan'"].map((t) => v.indexOf(squash(t)));
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])));
  assert.ok(has(v, "}).filter((g) => g.items.length)"), "an empty group is not shown");
});

test("every other action stays reachable: the sheet, the ⋯ menu, and Tautkan wali with its three ways", () => {
  for (const piece of ["Chat WA", "Tautkan wali kedua", "Kembalikan formulir", "Saya tahu nomor WA walinya", "Kirim kode ke wali", "Cetak slip kode", "Export Excel", "Kabar alfa", "Kirim permintaan maaf yang tertunda", "Formulir ini milik santri lain?"]) {
    assert.ok(has(v, piece), piece);
  }
  assert.ok(has(v, "if (key === 'check') openDetail(r, 'data')"));
});

test("an action asks the server for that row only; the whole list is read when the page opens", () => {
  assert.ok(has(v, "api.get('/wali/admin/progress', { params: { santriId }, cache: false })"));
  assert.equal((v.match(/load\(\{quiet:true\}\)/g) || []).length, 2, "only when a form may have moved, or the row could not be read");
});

test("from the statistics: the jilid and the status are already chosen", () => {
  assert.ok(has(v, "if (classOptions.value.some((c) => c.value === q.jilid)) classFilter.value = q.jilid"));
  assert.ok(has(v, "if (STATUS_FILTERS.some((f) => f.value === q.tampil))"));
});

test("Riwayat proses: the whole story in the sheet, what is waited for at its end", () => {
  assert.ok(has(v, '<ProfileTimeline v-else :steps="review.timeline || []" :next="nextStep" :now="now" />'));
  assert.ok(has(v, "return 'Menunggu dicek guru jilidnya atau admin'"));
  assert.ok(has(line, "Tampilkan {{ s.fold }} langkah di antaranya"));
  assert.ok(has(line, '<ol class="pt"'), "a list in order, read as one");
});

test("checking data is not an alarm: no red buttons, links or pills; red is for what went wrong only", () => {
  const file = raw("src/views/dashboard/admin/AdminWaliView.vue");
  const template = file.slice(0, file.indexOf("<script setup>"));
  for (const tag of template.match(/<[a-z-]+[^>]*is-danger[^>]*>/g) || []) assert.ok(/role="alert"/.test(tag), tag);
  assert.ok(has(squash(raw("src/utils/santriProfile.js")), "needs_fix: { label: 'Perlu diperbaiki', tone: 'warn' }"));
});

test("what waits is never hidden: menunggu wali / admin by name, the other jilid for Semua jilid, and no false Semua beres", () => {
  assert.ok(has(v, "title: 'Menunggu wali'") && has(v, "title: 'Menunggu admin'"));
  assert.ok(has(v, "if (isAdmin.value || !seesAll.value || !scope.value) return []"), "only a guru given Semua jilid");
  assert.ok(has(v, "if (!waits && !away) return 'Semua beres. Tidak ada yang perlu ditindak.'"));
  assert.ok(has(v, "Jilid lain · hanya dipantau"));
  assert.ok(has(v, "{{ seesAll ? 'Semua jilid' : 'Jilid saya' }}"));
});

test("a verified form with a correction asked is followed up: waiting first, then Ingatkan", () => {
  assert.ok(has(v, "(REMIND_STATUSES.includes(r.profileStatus) || noteOpen(r))"));
  assert.ok(has(v, "noteOpen(r) ? timeOf(r.verifiedNoteAt) : 0)"));
  assert.ok(has(v, "status: noteOpen(remind.value) ? 'verified_note' : remind.value.profileStatus"));
  assert.ok(has(v, "{ value: 'note', label: 'Perlu dibenahi' }"));
});

test("the list says the same as the tasks: no tick without a wali; who handles a jilid that is only looked at", () => {
  const state = v.slice(v.indexOf(squash("function rowState(r)")), v.indexOf(squash("const waliText")));
  assert.ok(state.indexOf("label:'Belumtertaut'") < state.indexOf("ok:true"), "unlinked before the tick");
  assert.ok(has(v, "Lepas tautan</button>"));
  assert.ok(has(v, "Menautkan, melepas tautan, dan verifikasi dilakukan {{ handledBy(detailClass) }}."));
  assert.ok(has(v, 'v-if="detailRow.canRestoreForm && canDecide(detailRow.classId)"'), "never a button the server refuses");
});
