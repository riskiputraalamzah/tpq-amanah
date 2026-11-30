import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isCloseButton, isSearchField, isTextField, isUnsaved } from '../src/utils/draftRules.js'

const field = (tagName, attrs = {}, extra = {}) => ({ tagName, getAttribute: (n) => attrs[n] ?? null, ...extra })

test('written fields are told apart from choices and search boxes', () => {
  assert.ok(isTextField(field('TEXTAREA')))
  assert.ok(isTextField(field('INPUT')))
  assert.ok(isTextField(field('INPUT', { type: 'number' })))
  assert.ok(!isTextField(field('INPUT', { type: 'checkbox' })))
  assert.ok(!isTextField(field('INPUT', { type: 'date' })))
  assert.ok(!isTextField(field('SELECT')))
  assert.ok(!isTextField(field('TEXTAREA', {}, { readOnly: true })))
  assert.ok(isSearchField(field('INPUT', { type: 'search' })))
  assert.ok(isSearchField(field('INPUT', { placeholder: 'Cari nama santri…' })))
  assert.ok(!isSearchField(field('INPUT', { placeholder: 'Contoh: Munaqosyah 2026' })))
})

test('× / Batal / Tutup close a pop-up; a button that does something does not', () => {
  for (const b of [
    { text: 'Batal' },
    { text: ' Tutup ' },
    { text: 'Nanti saja' },
    { text: '×', label: 'Tutup' },
    { text: '', label: 'Tutup rincian tanggal', className: 'iz-close' },
    { text: '×', className: 'close-btn' },
    { text: '', className: 'close-btn' },
    { text: '✕' },
  ]) assert.ok(isCloseButton(b), JSON.stringify(b))
  for (const b of [
    { text: 'Batalkan' },
    { text: 'Tutup konfirmasi' },
    { text: 'Tutup Buku', className: 'btn-close-book' },
    { text: '×', label: 'Hapus persyaratan 1' },
    { text: '', label: 'Hapus penerima 2', className: 'pd-close' },
    { text: 'Simpan' },
    { text: 'Tutup', type: 'submit' },
    { text: '', label: 'Halaman berikutnya' },
  ]) assert.ok(!isCloseButton(b), JSON.stringify(b))
})

test('typing stays unsaved until it was sent and the write succeeded', () => {
  assert.ok(!isUnsaved({ typed: 0 }), 'nothing typed')
  assert.ok(isUnsaved({ typed: 1 }))
  assert.ok(!isUnsaved({ typed: 1, action: 2, saved: 3 }), 'typed, pressed Simpan, saved')
  assert.ok(isUnsaved({ typed: 1, action: 2, saved: 0 }), 'saving failed')
  assert.ok(isUnsaved({ typed: 2, action: 1, saved: 3 }), 'a write of something else after typing')
  assert.ok(isUnsaved({ typed: 4, action: 2, saved: 3 }), 'typed again after saving')
  assert.ok(!isUnsaved({ typed: 1, saved: 2, inPopup: false }), 'a page that saves by itself')
})

test('the guard is installed, and no pop-up uses a close the guard cannot see', () => {
  const src = fileURLToPath(new URL('../src', import.meta.url))
  assert.match(readFileSync(join(src, 'main.js'), 'utf8'), /installDraftGuard\(\{ router, api \}\)/)
  const bad = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name.endsWith('.vue')) {
        // closing on mousedown / pointerdown of the dark area would run before the guard's click check
        if (/@(mousedown|pointerdown|touchstart|mouseup|pointerup)(\.[a-z]+)*\.self/.test(readFileSync(path, 'utf8'))) bad.push(path)
      }
    }
  }
  walk(src)
  assert.deepEqual(bad, [])
})
