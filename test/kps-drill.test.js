import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { commonOf, drillStart, hasChip, toggleChip } from '../src/utils/kpsDrill.js'
import { journalFromTests } from '../src/utils/kpsJournal.js'
import { nextText, placeText } from '../src/utils/kps.js'

test('a drill starts after the last one, else where most children are', () => {
  assert.deepEqual(drillStart('jilid', { 6: { next: { jilid: '6', page: 23, pageTo: 23 } } }, '6', []), { jilid: '6', page: 23, pageTo: 23 })
  const positions = [{ jilid: '6', page: 12 }, { jilid: '6', page: 32 }, { jilid: '6', page: 32 }, { jilid: '4', page: 2 }, null]
  assert.deepEqual(drillStart('jilid', {}, '6', positions), { jilid: '6', page: 32, pageTo: 32 })
  assert.deepEqual(drillStart('jilid', {}, '2', positions), { jilid: '2', page: 1, pageTo: 1 })
  assert.deepEqual(drillStart('quran', {}, '1', []), { surah: 1, ayatFrom: 1, ayatTo: 1 })
  assert.equal(commonOf([8, 7, 8], null), 8)
  assert.equal(commonOf([], null), null)
  assert.equal(toggleChip('Lancar', 'Dengung kurang'), 'Lancar, Dengung kurang')
  assert.equal(toggleChip('Lancar, Dengung kurang', 'lancar'), 'Dengung kurang')
  assert.ok(hasChip('Lancar, Dengung kurang', 'dengung kurang'))
})

test('a drill reads as a drill everywhere, and writes its own journal line', () => {
  const d = { kind: 'drill', base: 'jilid', jilid: '6', page: 20, pageTo: 22, result: 'lanjut' }
  assert.equal(placeText('drill', d), 'Drill Jilid 6 hal. 20-22')
  assert.equal(placeText('drill', { ...d, pageTo: 20 }), 'Drill Jilid 6 hal. 20')
  assert.equal(nextText(d), 'lancar')
  assert.equal(nextText({ ...d, result: 'ulang' }), 'perlu diulang')
  assert.equal(
    journalFromTests([d, { ...d }, { kind: 'jilid', jilid: '6', page: 32 }]),
    'Drill Tartil Jilid 6 hal 20–22; Baca Tartil Jilid 6 hal 32',
  )
  assert.equal(journalFromTests([{ kind: 'drill', base: 'quran', surah: 67, surahName: 'Al-Mulk', ayatFrom: 1, ayatTo: 10 }]), "Drill Al-Qur'an Surat Al-Mulk ayat 1–10")
})

test('the drill is offered in the KBM form, the KBM test page and Absen Santri; the wali card names it', () => {
  const read = (p) => readFileSync(fileURLToPath(new URL(`../src/${p}`, import.meta.url)), 'utf8')
  for (const p of ['views/dashboard/guru/DailyWorkspace.vue', 'views/dashboard/guru/KbmTesView.vue', 'views/dashboard/guru/AbsenSantriView.vue']) {
    assert.match(read(p), /<KpsDrill\b/, p)
    assert.match(read(p), /Drill bersama/, p)
  }
  assert.match(read('views/wali/WaliPrestasi.vue'), /kind === 'drill'/)
  assert.match(read('views/wali/WaliPrestasiCetak.vue'), /kind === 'drill'/)
})

test("a drill note that repeats the result is written once", async () => {
  const { repeatsResult } = await import("../src/utils/kps.js");
  assert.equal(repeatsResult({ kind: "drill", result: "lanjut", notes: " Lancar " }), true);
  assert.equal(repeatsResult({ kind: "drill", result: "lanjut", notes: "Lancar, mad pas" }), false);
  assert.equal(repeatsResult({ kind: "drill", result: "ulang", notes: "Lancar" }), false);
  assert.equal(repeatsResult({ kind: "jilid", result: "lanjut", notes: "Lancar" }), false);
});
