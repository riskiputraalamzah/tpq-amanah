import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  getBookVisibility,
  getBookType,
  getVisibilityOptionsForBook,
  getBookTypeCopy,
  buildPublicHelpWaUrl,
} from '../src/utils/savingsMeta.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const readView = (rel) => fs.readFileSync(path.resolve(__dirname, '..', 'src', 'views', rel), 'utf8')

test('visibility normalization handles 3-tier and legacy isPublished fields', () => {
  assert.equal(getBookVisibility({ createdByRole: 'guru', isPublished: false }), 'private')
  assert.equal(getBookVisibility({ createdByRole: 'guru', isPublished: true }), 'public')
  assert.equal(getBookVisibility({ createdByRole: 'guru', visibility: 'internal' }), 'internal')
  // Admin books are always open to teachers (never private)
  assert.equal(getBookVisibility({ createdByRole: 'admin', isPublished: false }), 'internal')
  assert.equal(getBookVisibility({ createdByRole: 'admin', visibility: 'private' }), 'internal')
  assert.equal(getBookVisibility({ createdByRole: 'admin', visibility: 'public' }), 'public')

  assert.deepEqual(
    getVisibilityOptionsForBook({ isAdminBook: true }).map((o) => o.value),
    ['internal', 'public'],
  )
  assert.deepEqual(
    getVisibilityOptionsForBook({ isAdminBook: false }).map((o) => o.value),
    ['private', 'internal', 'public'],
  )
})

test('bookType adapts terminology between santri and general (Kas Umum)', () => {
  assert.equal(getBookType({ createdByRole: 'admin' }), 'general')
  assert.equal(getBookType({ createdByRole: 'guru' }), 'santri')
  assert.equal(getBookType({ createdByRole: 'guru', bookType: 'general' }), 'general')

  const generalCopy = getBookTypeCopy({ bookType: 'general' })
  assert.match(generalCopy.incomeFieldLabel, /Sumber/i)
  assert.equal(generalCopy.summaryTabLabel, 'Rekap Sumber')

  const santriCopy = getBookTypeCopy({ bookType: 'santri' })
  assert.match(santriCopy.incomeFieldLabel, /Santri/i)
  assert.equal(santriCopy.summaryTabLabel, 'Rekap Santri')
})

test('PublicSavingsView uses real TPQ WA contact and distinguishes internal vs private', () => {
  const pubSrc = readView('PublicSavingsView.vue')
  assert.ok(!pubSrc.includes('6281234567890'), 'placeholder WA number must not remain')
  assert.ok(buildPublicHelpWaUrl('Kas TPQ').startsWith('https://wa.me/6289530397058?text='))
  assert.ok(pubSrc.includes('Internal Guru'))
  assert.ok(pubSrc.includes('recordedByName'))
})

test('Savings views wire 3-tier visibility, scope tabs, and transaction-level modify guards', () => {
  const guruList = readView('dashboard/guru/SavingsView.vue')
  assert.ok(guruList.includes("activeScope === 'shared'"))
  assert.ok(guruList.includes("activeScope === 'others'"))
  assert.ok(guruList.includes('VISIBILITY_OPTIONS'))

  const detail = readView('dashboard/guru/SavingsDetailView.vue')
  assert.ok(detail.includes('canModifyTx(tx)'))
  assert.ok(detail.includes('isReadOnlyBook'))
  assert.ok(detail.includes('isGeneralBook'))
})
