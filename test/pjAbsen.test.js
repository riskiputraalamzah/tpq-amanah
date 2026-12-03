// PJ Absen (backend services/absen_pj_service.js): the source of the pieces on the Absen Santri page and the KBM form.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { squash, has } from "./helpers/sourceText.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => squash(fs.readFileSync(path.join(here, "..", "src", rel), "utf8"));
const hold = read("components/absen/HoldConfirm.vue");
const open = read("components/absen/PjOpenCard.vue");
const takeover = read("components/absen/PjTakeoverSheet.vue");
const recheck = read("components/absen/PjRecheckSheet.vue");
const view = read("views/dashboard/guru/AbsenSantriView.vue");
const actions = read("composables/usePjActions.js");
const dock = read("components/absen/PjDock.vue");
const effect = read("components/absen/PjHoldFx.vue");
const kbm = read("views/dashboard/guru/DailyWorkspace.vue");

test("HoldConfirm: press and hold (pointer and keyboard), rolls back when let go early, no motion when reduced", () => {
  assert.ok(has(hold, '@pointerdown="start"'));
  assert.ok(has(hold, '@pointercancel="stop"'));
  assert.ok(has(hold, "if (e.key !== ' ' && e.key !== 'Enter') return"), "Space / Enter hold too");
  assert.ok(has(hold, "emit('release') rollBack()"), "let go early: the fill and the effect go back");
  assert.ok(has(hold, "emit('confirm')"));
  assert.ok(has(hold, "@media (prefers-reduced-motion: reduce)"));
  assert.ok(has(hold, "@contextmenu.prevent"), "a long press does not open the phone's menu");
});

test("Buka Absen: the hold also confirms the teacher's own attendance; joining as a helper when a PJ exists", () => {
  assert.ok(has(actions, "api.post('/santri-presence/pj/open', { date, slot, confirmHadir: true })"));
  assert.ok(has(open, "datang awal, bantu sesi {{ slotLabel }}"));
  assert.ok(has(open, "'Tahan: catat hadir & bantu absen'"));
  assert.ok(has(actions, "seal: pj,"), "the PJ seal only for the PJ, not for a helper");
});

test("Ambil alih PJ needs a reason before the hold; the check-again list re-marks in the teacher's name", () => {
  assert.ok(has(takeover, ':disabled="!reasonOk"'));
  assert.ok(has(actions, "api.post('/santri-presence/pj/takeover'"));
  assert.ok(has(takeover, "<Teleport to=\"body\">"));
  assert.ok(has(recheck, "<Teleport to=\"body\">"));
  assert.ok(has(recheck, "Tetap alfa"));
  assert.ok(has(view, "queue(santriId, status) // also \"Tetap alfa\""));
});

test("Absen Santri page: a guru marks today's sesi only once it has a PJ; the admin is warned, never PJ", () => {
  assert.ok(has(view, "const canMark = computed(() => !!sheet.value?.canEdit && !(!isAdmin.value && isToday.value && isLive.value && !sheet.value?.pj))"));
  assert.ok(has(view, "if (!sh || isAdmin.value || !isLive.value || !isToday.value || !sh.pjMe) return false"));
  assert.ok(has(view, "Sesi ini belum dibuka PJ Absen. Admin tetap bisa mengisi dan mengoreksi, tetapi tidak menjadi PJ."));
  assert.ok(has(view, "tanggung jawab {{ groupGap(g).who }}"));
  assert.ok(has(view, "Dikosongkan (Mode Hujan) oleh"));
  assert.ok(has(view, "if (/^\\d{4}-\\d{2}-\\d{2}$/.test(qd) && qd <= today) date.value = qd"), "opens the sesi from the WhatsApp link");
});

test("KBM form: the alfa someone else wrote at the roll call and the children it did not record are pointed out", () => {
  assert.ok(has(kbm, "s.presenceSource === 'absen' && s.presenceById && s.presenceById !== authStore.user?.id"));
  assert.ok(has(kbm, "data.presenceNote && !s.fromPresence && !s.titip"));
  assert.ok(has(kbm, "remindPjCheck();"));
  assert.ok(has(kbm, "Belum tercatat saat absen awal, pastikan"));
});

test("the hold drives the full-screen effect on both buttons; it lives on the page, outlasting the card", () => {
  for (const source of [open, takeover, dock]) {
    assert.ok(has(source, '@progress="fx.holding"') && has(source, '@release="fx.release"'));
    assert.ok(has(source, ':duration="PJ_HOLD_MS"'));
    assert.ok(has(source, "usePjActions()"));
  }
  assert.ok(actions.indexOf("fx.waiting(") < actions.indexOf("awaitrequest()") && actions.indexOf("awaitrequest()") < actions.indexOf("fx.win("), "the celebration only after the server said yes");
  assert.ok(actions.includes("fx.fail(error.value)"));
  assert.ok(has(view, "<PjHoldFx />"));
  assert.ok(has(view, "if (pjFx.active()) return void pjFx.closed().then(maybeOpenRecheck)"), "the check-again list waits for the effect");
  assert.ok(has(view, "await pjFx.closed()"));
  assert.ok(has(hold, "if (holding.value) emit('release')"), "a button that disappears under the finger releases the effect");
  assert.ok(has(effect, "pointer-events: none;"), "touches stay with the button while holding");
  assert.ok(has(effect, "fx.close() // leaving the page never leaves the screen covered"));
  assert.ok(has(effect, '@pointerdown="tapStarted = true"') && has(effect, "if (tapStarted) fx.dismiss()"), "lifting the holding finger does not close the celebration");
  assert.ok(has(effect, "@media (prefers-reduced-motion: reduce)"));
});

test("KBM form asks for the PJ first (hold, or only the own jilid), and the KBM is never refused for want of one", () => {
  assert.ok(has(kbm, "<PjOpenCard :key=\"`${targetDate}|${selectedSlotId}`\" kbm"));
  assert.ok(has(kbm, '<section v-if="selectedLevelId && !pjAsk" class="workspace-section glass-card">'));
  assert.ok(has(kbm, "setAbsenPj(data.existingSession ? { ...data.absenPj, ask: false } : data.absenPj);"));
  assert.ok(has(kbm, "if (!pjAsk.value) remindPjCheck();"), "the check of the roll call waits for the answer");
  assert.ok(has(kbm, "<PjHoldFx />"));
  assert.ok(has(open, "Hanya isi {{ levelName }}"));
  assert.ok(has(view, "Jilid lain menunggu PJ Absen."));
  assert.ok(has(read("views/dashboard/guru/GuruDashboard.vue"), "<PjMissingCard"));
  assert.ok(has(read("views/dashboard/admin/AdminDashboard.vue"), "<PjMissingCard"));
  assert.ok(has(read("components/absen/PjMissingCard.vue"), "belum punya PJ Absen"));
  assert.ok(has(read("components/absen/PjMissingCard.vue"), "/santri-presence/pj/remind"));
});

test("Absen Santri: the PJ panel stays at the bottom, the list waits behind it, a blocked tap points to the button", () => {
  assert.ok(has(view, "<PjDock v-if=\"dockMode\""));
  assert.ok(!view.includes("<PjOpenCard"), "no second card above the list");
  assert.ok(has(view, "if (canTakeOver.value && sh.pj.absent && dockSkipped.value !== sheetPjKey.value) return 'takeover'"));
  assert.ok(has(view, "if (!canMark.value && dockMode.value && !isLocked(id)) nudge.value += 1"));
  assert.ok(has(view, "'is-waiting': listWaits"));
  assert.ok(has(view, ".as:has(.as-search:focus) .pd { display: none; }"), "never over the phone's keyboard");
  assert.ok(has(dock, "position: sticky; bottom: calc(var(--nav-h, 0px) + var(--nav-over, 0px) + 12px);"), "above the phone's bottom bar");
  assert.ok(has(dock, "background: #053d2c;") && has(dock, 'tone="gold"'));
  assert.ok(has(dock, "Tahan tombol ini dulu untuk mulai absen") && has(dock, 'role="status"'));
  assert.ok(has(dock, "Hanya bantu absen"), "a teacher may help without taking the task over");
  assert.ok(has(dock, "@media (prefers-reduced-motion: reduce)"));
});
