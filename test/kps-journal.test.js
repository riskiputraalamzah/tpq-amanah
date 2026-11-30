import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { applyJournalLine, journalFromTests, pageRanges } from '../src/utils/kpsJournal.js'

test('pages are written as short ranges', () => {
  assert.equal(pageRanges([33, 32, 24, 32]), '24, 32–33')
  assert.equal(pageRanges([5]), '5')
  assert.equal(pageRanges([]), '')
})

test('one journal line from the tests of a KBM', () => {
  const jilid = (j, page) => ({ kind: 'jilid', jilid: j, page })
  assert.equal(journalFromTests([jilid('6', 32), jilid('6', 33), jilid('4', 24)]), 'Baca Tartil Jilid 4 hal 24; Baca Tartil Jilid 6 hal 32–33')
  assert.equal(
    journalFromTests([
      { kind: 'quran', surah: 2, surahName: 'Al-Baqarah', ayatFrom: 6, ayatTo: 10 },
      { kind: 'quran', surah: 2, surahName: 'Al-Baqarah', ayatFrom: 1, ayatTo: 5 },
      { kind: 'hafalan', surah: 114, surahName: 'An-Nas', ayatFrom: 1 },
    ]),
    "Tadarus Al-Qur'an Surat Al-Baqarah ayat 1–10; Hafalan Surat An-Nas",
  )
  assert.equal(journalFromTests([]), '')
})

test("the teacher's own words stay; only the line added before is renewed", () => {
  assert.equal(applyJournalLine('', '', 'Baca Tartil Jilid 6 hal 32'), 'Baca Tartil Jilid 6 hal 32')
  assert.equal(applyJournalLine('Doa harian', '', 'Baca Tartil Jilid 6 hal 32'), 'Doa harian; Baca Tartil Jilid 6 hal 32')
  assert.equal(applyJournalLine('Doa harian; Baca Tartil Jilid 6 hal 32', 'Baca Tartil Jilid 6 hal 32', 'Baca Tartil Jilid 6 hal 32–33'), 'Doa harian; Baca Tartil Jilid 6 hal 32–33')
  assert.equal(applyJournalLine('Baca Tartil Jilid 6 hal 32', '', 'Baca Tartil Jilid 6 hal 32'), 'Baca Tartil Jilid 6 hal 32', 'not twice')
  assert.equal(applyJournalLine('Doa harian', 'x', ''), 'Doa harian')
})

test('the quick material says Tartil, and the app asks browsers to keep it light', () => {
  const read = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8')
  const workspace = read('src/views/dashboard/guru/DailyWorkspace.vue')
  assert.ok(!/tartila/i.test(workspace))
  assert.match(workspace, /Baca Tartil"/)
  assert.match(read('index.html'), /<meta name="color-scheme" content="only light" \/>/)
  assert.match(read('src/style.css'), /color-scheme: only light;/)
})
