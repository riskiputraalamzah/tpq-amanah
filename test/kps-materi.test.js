import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { placeText, nextText, materiBadgeLabel, inferMateriCategory } from '../src/utils/kps.js'
import { journalFromTests } from '../src/utils/kpsJournal.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const read = (rel) => fs.readFileSync(path.resolve(__dirname, '..', 'src', rel), 'utf8')

test('non-jilid materi wording & badge inference are natural and consistent', () => {
  assert.equal(inferMateriCategory("Tadarrus Al-Qur'an"), 'tadarrus')
  assert.equal(inferMateriCategory('Doa Harian & Hadits'), 'hafalan')
  assert.equal(inferMateriCategory('Fasholatan & Wudhu'), 'praktek')
  assert.equal(inferMateriCategory('Kisah Nabi'), 'materi')

  assert.equal(placeText('materi', { topic: "Tadarrus Al-Qur'an" }), "Tadarrus Al-Qur'an")
  assert.equal(placeText('materi', { topic: 'Tadarrus', surah: 18, surahName: 'Al-Kahfi', ayatFrom: 1, ayatTo: 10 }), 'Tadarrus · QS Al-Kahfi ayat 1-10')
  assert.equal(nextText({ kind: 'materi', topic: "Tadarrus Al-Qur'an", category: 'tadarrus', result: 'lanjut' }), 'lancar')
  assert.equal(nextText({ kind: 'materi', topic: 'Fasholatan & Wudhu', source: 'journal', result: 'lanjut' }), 'mengikuti kegiatan kelas')
  assert.equal(nextText({ kind: 'materi', topic: 'Doa Harian', category: 'hafalan', result: 'ulang' }), 'perlu murojaah')
  assert.equal(materiBadgeLabel({ topic: 'Fasholatan & Wudhu' }), 'Praktek')
})

test('journalFromTests includes non-jilid materi entries cleanly', () => {
  const line = journalFromTests([
    { kind: 'materi', topic: "Tadarrus Al-Qur'an", category: 'tadarrus' },
    { kind: 'materi', topic: "Tadarrus Al-Qur'an", category: 'tadarrus' },
  ])
  assert.equal(line, "Tadarrus Al-Qur'an")
})

test('DailyWorkspace, WaliPrestasi, and WaliPrestasiCetak wire Fokus KBM & non-jilid materi display', () => {
  const dw = read('views/dashboard/guru/DailyWorkspace.vue')
  assert.ok(dw.includes('Fokus kegiatan KBM hari ini'))
  assert.ok(dw.includes('recordJournalToKps'))
  assert.ok(dw.includes('<KpsMateri'))

  const wp = read('views/wali/WaliPrestasi.vue')
  assert.ok(wp.includes('materiBadgeLabel(t)'))
  assert.ok(wp.includes('Riwayat mengaji &amp; kegiatan'))

  const wpc = read('views/wali/WaliPrestasiCetak.vue')
  assert.ok(wpc.includes('Jilid / Surat / Materi'))
  assert.ok(wpc.includes('materiCol(t)'))
})
