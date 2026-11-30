import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { homeActivities, markResultsSeen, readSeen } from '../src/utils/waliActivities.js'

const memory = () => {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }
}
const item = (id, extra = {}) => ({ id, title: id, payment: 'Lunas', paymentState: 'lunas', need: '', resultAt: null, finished: false, ...extra })

test('the number counts only what needs the parent; a new result once', () => {
  const store = memory()
  const list = [
    item('wisata'),
    item('munaqosyah', { resultAt: '2026-11-30T02:00:00.000Z', finished: true }),
    item('iuran', { need: 'bayar', payment: 'Belum bayar', paymentState: 'belum' }),
    item('susulan', { need: 'ttd' }),
  ]
  const first = homeActivities('s1', list, readSeen('s1', store))
  assert.equal(first.count, 3)
  assert.deepEqual(first.lines.map((l) => [l.id, l.text]), [['munaqosyah', 'Hasil sudah keluar'], ['iuran', 'Belum bayar'], ['susulan', 'Tinggal tanda tangan']])
  assert.equal(first.lines[2].to, '/wali/santri/s1/susulan/susulan')
  assert.equal(first.lines[0].to, '/wali/santri/s1/kegiatan')

  markResultsSeen('s1', [{ id: 'munaqosyah', resultsAt: '2026-11-30T02:00:00.000Z' }, { id: 'wisata', resultsAt: null }], store)
  const after = homeActivities('s1', list, readSeen('s1', store))
  assert.equal(after.count, 2)
  assert.deepEqual(after.lines.map((l) => l.id), ['iuran', 'susulan', 'wisata'])
  // announced again after a correction: news again
  assert.equal(homeActivities('s1', [item('munaqosyah', { resultAt: '2026-12-01T02:00:00.000Z' })], readSeen('s1', store)).count, 1)
  assert.equal(homeActivities('s2', [list[1]], readSeen('s2', store)).count, 1, 'per child')
})

test('nothing to do: no number; a finished kegiatan reads Selesai', () => {
  const out = homeActivities('s1', [item('a', { finished: true }), item('b')], {})
  assert.equal(out.count, 0)
  assert.deepEqual(out.lines.map((l) => l.text), ['Selesai', 'Lunas'])
  assert.deepEqual(homeActivities('s1', undefined, {}), { count: 0, lines: [] })
})

test('the portal uses it: home counts, the Kegiatan page marks the result as opened', () => {
  const read = (p) => readFileSync(fileURLToPath(new URL(`../src/${p}`, import.meta.url)), 'utf8')
  assert.match(read('views/wali/WaliHome.vue'), /homeActivities\(/)
  assert.ok(!read('views/wali/WaliHome.vue').includes('{{ s.activities.length }}'))
  assert.match(read('views/wali/WaliKegiatan.vue'), /markResultsSeen\(santriId/)
})
