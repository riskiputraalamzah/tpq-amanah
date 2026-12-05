<template>
  <!-- Kartu Prestasi to print / save as PDF: A4 portrait with the columns of the paper card (user decision 2026-11-28) -->
  <div class="kc-page">
    <div class="kc-tools no-print">
      <router-link :to="`/wali/santri/${santriId}/prestasi`" class="w-back">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
        Kartu prestasi
      </router-link>
      <!-- printed only from the newest data (the phone may show an older copy for a moment) -->
      <button type="button" class="w-btn w-btn-primary" :disabled="!data || refreshing" @click="print">{{ refreshing ? 'Memperbarui…' : 'Cetak / Simpan PDF' }}</button>
      <p class="w-help">Pilih "Simpan sebagai PDF" di jendela cetak untuk menyimpan ke HP. Ukuran kertas A4 tegak.</p>
    </div>

    <PageSkeleton v-if="loading" :rows="4" label="Menyiapkan kartu" />
    <p v-else-if="loadError" class="w-note is-danger" role="alert">{{ loadError }}</p>

    <article v-else-if="data" class="kc-sheet">
      <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="kc-kop" />
      <header class="kc-head">
        <strong class="kc-title">KARTU PRESTASI SANTRI</strong>
        <div class="kc-legend">Kriteria nilai: <b>A</b> 8,6–10 · <b>B</b> 7,6–8,5 · <b>C</b> ≤ 7,5</div>
      </header>

      <dl class="kc-meta">
        <div><dt>Nama</dt><dd>{{ data.santri.name }}</dd></div>
        <div><dt>Jilid</dt><dd>{{ levelName(data.santri.classId) || '-' }}</dd></div>
        <div><dt>No. Induk</dt><dd>{{ data.santri.nomorInduk || '-' }}</dd></div>
        <div><dt>Bulan</dt><dd>{{ monthLabel(data.month) }}</dd></div>
        <div><dt>Wali</dt><dd>{{ waliName || '-' }}</dd></div>
        <div><dt>Ringkasan</dt><dd>{{ data.stats.count }}× tes ({{ data.stats.lanjut }} lanjut, {{ data.stats.ulang }} ulang)<template v-if="data.stats.drills"> · drill {{ data.stats.drills }}×</template><template v-if="data.stats.activities"> · kegiatan {{ data.stats.activities }}×</template></dd></div>
      </dl>

      <table class="kc-table">
        <thead>
          <tr>
            <th class="c-no">No</th>
            <th class="c-date">Tanggal</th>
            <th class="c-jilid">Jilid / Surat / Materi</th>
            <th class="c-page">Halaman / Ayat / Jenis</th>
            <th class="c-score">Nilai</th>
            <th>Keterangan</th>
            <th class="c-guru">Paraf ustadz/ah</th>
            <th class="c-wali">Paraf wali</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(t, i) in rows" :key="t.id">
            <td class="c-no">{{ i + 1 }}</td>
            <td class="c-date">{{ dayLabel(t.date) }}</td>
            <td class="c-jilid">{{ materiCol(t) }}</td>
            <td class="c-page">{{ pageCol(t) }}</td>
            <td class="c-score">{{ entryScore(t) }}</td>
            <td>{{ resultText(t) }}<template v-if="entryNotes(t)"> · {{ entryNotes(t) }}</template></td>
            <td class="c-guru">
              <SignatureImage v-if="data.signatures[t.guruId]" :sig="data.signatures[t.guruId]" :width="66" :height="28" color="#111" :stroke="8" :label="`Paraf ${t.guruName}`" />
              <!-- no drawn signature yet: a small name, so it stays known who tested -->
              <span v-else class="kc-name">{{ t.guruName }}</span>
            </td>
            <td class="c-wali">
              <SignatureImage v-if="entrySigned(t) && t.sign && data.signatures[t.sign.waliId]" :sig="data.signatures[t.sign.waliId]" :width="46" :height="20" color="#111" :stroke="4" />
              <span v-else-if="entrySigned(t)" class="kc-check">✓ {{ t.sign?.name || '' }}</span>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="8" class="kc-none">Belum ada tes di bulan ini.</td>
          </tr>
        </tbody>
      </table>

      <div v-if="data.kepala?.name" class="kc-sign">
        <span>Mengetahui,</span>
        <span>Kepala TPQ Amanah</span>
        <SignatureImage v-if="data.kepala.sig" :sig="data.kepala.sig" :width="150" :height="58" color="#111" :stroke="3" label="Tanda tangan Kepala TPQ" />
        <i v-else class="kc-blank"></i>
        <b>{{ data.kepala.name }}</b>
      </div>

      <footer class="kc-foot">
        <span>Dicetak dari portal wali TPQ Amanah, {{ printedAt }}. Setiap paraf tercatat atas akun dan waktunya.</span>
      </footer>
    </article>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PageSkeleton from '@/components/PageSkeleton.vue'
import SignatureImage from '@/components/signature/SignatureImage.vue'
import { useWaliResource } from '@/composables/useWaliResource'
import { WALI_KEYS, waliFetch } from '@/utils/waliData'
import { dayLabel, monthLabel, mergeDrills, entryNotes, entryScore, entrySigned, materiBadgeLabel } from '@/utils/kps'

const route = useRoute()
const santriId = route.params.santriId
const month = String(route.query.month || '')
const levelName = (id) => (String(id) === '7' ? 'Marhalah' : id ? `Jilid ${id}` : '')
// a jilid page (the child's own test, or a drill of a range of pages)
const isPaged = (t) => t.kind === 'jilid' || (t.kind === 'drill' && t.base === 'jilid')
const pages = (t) => (t.pageTo && t.pageTo !== t.page ? `${t.page}-${t.pageTo}` : `${t.page}`)
const ayat = (t) => (t.ayatTo && t.ayatTo !== t.ayatFrom ? `${t.ayatFrom}-${t.ayatTo}` : `${t.ayatFrom}`)
const materiCol = (t) => {
  if (t.kind === 'materi') return t.place || t.topic || 'Kegiatan KBM'
  if (isPaged(t)) return `Jilid ${t.jilid}`
  return `${t.kind === 'hafalan' ? 'Hafalan ' : ''}${t.surahName || ''}`
}
const pageCol = (t) => {
  if (t.kind === 'materi') return t.surah ? ayat(t) : materiBadgeLabel(t)
  return isPaged(t) ? pages(t) : ayat(t)
}
const resultText = (t) => {
  if (t.kind === 'materi') return t.next ? t.next[0].toUpperCase() + t.next.slice(1) : 'Mengikuti kegiatan'
  return t.kind === 'drill' ? `Drill · ${t.result === 'ulang' ? 'perlu diulang' : 'lancar'}` : `${t.result === 'lanjut' ? 'Lanjut' : 'Ulang'}${t.drill ? ' · drill bersama' : ''}`
}

const res = useWaliResource(() => WALI_KEYS.prestasi(santriId, month), () => waliFetch.prestasi(santriId, month))
const data = computed(() => res.data.value)
const loading = computed(() => res.loading.value)
const loadError = computed(() => res.error.value)
const refreshing = computed(() => res.refreshing.value)
// oldest first, like a paper card filled day by day
const rows = computed(() => mergeDrills(data.value?.tests || []).reverse())
// the parent's name (from the shared store: instant when Beranda was opened before)
const me = useWaliResource(() => WALI_KEYS.me, () => waliFetch.me())
const waliName = computed(() => me.data.value?.wali?.name || '')
const printedAt = (() => {
  const d = new Date(Date.now() + 7 * 3600 * 1000)
  return `${d.getUTCDate()} ${monthLabel(d.toISOString().slice(0, 7))}`
})()
const print = () => window.print()
</script>

<style scoped>
.kc-page { display: grid; gap: 14px; }
.kc-tools { display: grid; gap: 8px; }
.kc-sheet {
  padding: 18px 16px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid var(--w-line);
  color: #111;
  overflow-x: auto;
}
.kc-kop { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 261; margin-bottom: 10px; }
.kc-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; padding-bottom: 6px; border-bottom: 2.5px solid #0a5c40; }
.kc-title { font-size: 1.05rem; font-weight: 700; letter-spacing: 0.04em; color: #053d2c; }
.kc-legend { font-size: 0.7rem; color: #444; text-align: right; line-height: 1.5; }
.kc-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 20px;
  margin: 12px 0;
  font-size: 0.8rem;
}
.kc-meta div { display: flex; gap: 6px; }
.kc-meta dt { width: 72px; flex: none; color: #444; }
.kc-meta dt::after { content: ':'; }
.kc-meta dd { margin: 0; font-weight: 700; }
.kc-table { width: 100%; min-width: 640px; border-collapse: collapse; font-size: 0.74rem; }
.kc-table th { padding: 6px 4px; background: #0a5c40; color: #fff; border: 1px solid #0a5c40; font-weight: 700; }
.kc-table td { padding: 4px 5px; border: 1px solid #999; vertical-align: middle; height: 34px; }
.c-no, .c-jilid, .c-page, .c-score { text-align: center; }
.c-no { width: 26px; }
.c-date { width: 86px; }
.c-score { width: 52px; font-weight: 700; }
.c-guru { width: 92px; text-align: center; }
.c-wali { width: 66px; text-align: center; }
.c-guru :deep(svg), .c-wali :deep(svg) { display: block; margin: 0 auto; }
.kc-name { font-size: 0.66rem; color: #333; }
.kc-sign { display: grid; justify-items: center; gap: 2px; width: 220px; margin: 18px 0 0 auto; font-size: 0.8rem; text-align: center; break-inside: avoid; }
.kc-sign b { min-width: 170px; padding-top: 2px; border-top: 1px solid #111; }
.kc-blank { display: block; height: 58px; }
.kc-check { font-size: 0.66rem; font-weight: 700; color: #0a5c40; }
.kc-none { text-align: center; color: #555; }
.kc-foot { margin-top: 12px; font-size: 0.7rem; color: #444; }
</style>

<style>
/* Printing: only the card, A4 portrait */
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  html, body, .wali-shell, .wali-main { background: #fff !important; }
  .wali-bar, .no-print, nav, .mc-nav { display: none !important; }
  .wali-main { padding: 0 !important; max-width: none !important; }
  .kc-sheet { border: 0 !important; padding: 0 !important; overflow: visible !important; }
  .kc-table { min-width: 0 !important; }
  .kc-table th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .kc-table thead { display: table-header-group; }
  .kc-table tr { break-inside: avoid; }
}
</style>
