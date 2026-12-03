// Santri set nonaktif by a guru: the sheet, the santri list and the read-only portal (backend santri_status_service.js)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('DeactivateSheet: names what will happen, asks for a reason, and tells the wali only on request', () => {
  const s = read('components/santri/DeactivateSheet.vue')
  assert.match(s, /deactivate-preview/)
  assert.match(s, /role="dialog"/)
  assert.match(s, /v-for="r in info\.reasons"/)
  assert.match(s, /tellWali = ref\(false\)/)
})

test('SantriManager: deactivating always goes through the sheet, and can be undone', () => {
  const s = read('components/SantriManager.vue')
  assert.match(s, /<DeactivateSheet/)
  assert.match(s, /\/reactivate/)
  assert.doesNotMatch(s, /soft=true/)
})

test('portal: an inactive child is shown read only, without izin or alfa crosscheck', () => {
  const home = read('views/wali/WaliHome.vue')
  assert.match(home, /v-if="!s\.inactive" :to="`\/wali\/santri\/\$\{s\.santriId\}\/izin`"/)
  assert.match(home, /s\.thisMonth\?\.alfa > 0 && !s\.inactive/)
  assert.match(read('views/wali/WaliIzinPick.vue'), /filter\(\(s\) => !s\.inactive\)/)
  const form = read('views/wali/WaliSantriForm.vue')
  const ro = form.slice(form.indexOf('v-else-if="santri.inactive"'), form.indexOf('v-else-if="done"'))
  assert.ok(ro.includes('<dl') && !ro.includes('<input') && !ro.includes('<button'))
})

test('portal: paraf, rapor signature and alfa correction are hidden for an inactive child', async () => {
  assert.match(read('views/wali/WaliPrestasi.vue'), /data\.unsignedCount && !inactive/)
  assert.match(read('views/wali/WaliRaporDetail.vue'), /v-if="!inactive" class="w-card rd-wali"/)
  assert.match(read('views/wali/WaliProgress.vue'), /canReport = .*!inactive\.value/)
})
