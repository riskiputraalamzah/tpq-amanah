import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { squash, has } from "./helpers/sourceText.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => squash(fs.readFileSync(path.join(here, "..", p), "utf8"));

test("Data Wali: the linked wali and Lepas are in the detail sheet of every santri, also with an empty form, for admin and jilid guru", () => {
  const v = read("src/views/dashboard/admin/AdminWaliView.vue");
  assert.ok(has(v, `<div v-if="detail.part === 'ringkas' || detailStatus === 'empty'" class="wv-sheet-body">`), "empty rows like Syifa can be unlinked");
  assert.ok(has(v, `<li v-for="g in detailGuardians" :key="g.waliId" class="wv-guardian-item">`));
  assert.ok(has(v, `<button v-if="canAct(detailClass)" type="button"`), "the sheet: admin + jilid guru (actClassIds, the server's rule), not admin-only");
  assert.ok(!has(v, `<button v-if="isAdmin" type="button" class="wv-link is-danger" @click="unlink(g)">`), "old admin-only unlink guard replaced");
  assert.ok(has(read("src/components/santri/UnlinkWaliSheet.vue"), "Tautan wali dilepas, wali dikabari lewat WA."));
});

test("AdminWaliView: verified data supports sending and resolving an advisory note without downgrading verified status", () => {
  const v = read("src/views/dashboard/admin/AdminWaliView.vue");
  assert.ok(has(v, `v-if="review.profile.status === 'verified' && review.canSendVerifiedNote"`));
  assert.ok(has(v, "api.post(`/wali/admin/santri/${review.value.santri.id}/verified-note`, { note: verifiedNoteInput.value })"));
  assert.ok(has(v, "api.delete(`/wali/admin/santri/${review.value.santri.id}/verified-note`)"));
  assert.ok(has(v, "'Pesan pembenahan dikirim ke WA wali, status tetap terverifikasi'"));
  assert.ok(has(v, "if (noteOpen(r)) return { label: 'Perlu dibenahi', tone: 'warn' }"));
});

test("Wali portal: verified note is highlighted on WaliHome and WaliSantriForm while keeping Terverifikasi", () => {
  const home = read("src/views/wali/WaliHome.vue");
  assert.ok(has(home, `v-if="s.profileStatus === 'verified' && s.verifiedNote"`));
  assert.ok(has(home, `<span class="w-pill is-ok">{{ status(s).label }}</span>`));
  assert.ok(has(home, `<span class="w-pill is-warn">Perlu dibenahi</span>`));
  assert.ok(has(home, "Perbarui data sekarang"));

  const form = read("src/views/wali/WaliSantriForm.vue");
  assert.ok(has(form, `v-if="verifiedNote" class="w-note is-warn"`));
  assert.ok(has(form, "verifiedNote.value = data.profile.verifiedNote || ''"));
  assert.ok(has(form, "Data ananda tetap berstatus <strong>Terverifikasi</strong>."));
});
