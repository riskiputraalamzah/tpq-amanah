<template>
  <!-- "Laporan Hasil Munaqosyah – TPQ Amanah": A4 portrait pages laid out like the BMQ At-Tartil forms.
       A TPQ report based on the official SK (never a copy of the SK with the BMQ officials' signatures). -->
  <div class="mpp">
    <!-- 1. the decision -->
    <section class="mpp-page">
      <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="mpp-kop" />
      <h1 class="mpp-title">LAPORAN HASIL MUNAQOSYAH</h1>
      <p class="mpp-lead">
        Berdasarkan hasil munaqosyah santri{{ d.levelLabel ? ` tingkat ${d.levelLabel}` : '' }}<template v-if="days"> yang diselenggarakan pada {{ days }}</template><template v-if="d.place"> di {{ d.place }}</template><template v-if="d.organizer"> oleh {{ d.organizer }}</template><template v-if="d.skNumber">, sesuai Surat Keputusan Nomor {{ d.skNumber }}</template>, dengan ini disampaikan bahwa:
      </p>
      <dl class="mpp-id">
        <div><dt>Nama</dt><dd>{{ d.santri.name }}</dd></div>
        <div><dt>Paket</dt><dd>{{ paket }}</dd></div>
        <div><dt>No. Peserta</dt><dd>{{ d.santri.no ?? '-' }}</dd></div>
        <div><dt>Dari TPQ</dt><dd>"AMANAH" SAWOTRATAP</dd></div>
      </dl>
      <div class="mpp-verdict">
        <span>Dinyatakan</span>
        <strong>
          <s v-if="!d.result.passed">LULUS</s><b v-else>LULUS</b>
          /
          <s v-if="d.result.passed">BELUM LULUS</s><b v-else>BELUM LULUS</b>
        </strong>
      </div>

      <table class="mpp-table mpp-sum">
        <thead><tr><th>No</th><th>Bidang yang dinilai</th><th>Nilai maks</th><th>Nilai</th></tr></thead>
        <tbody>
          <tr v-for="(f, i) in d.template.forms" :key="f.id">
            <td class="c">{{ i + 1 }}</td>
            <td>{{ f.label }}<template v-if="f.decides"> <i>(penentu kelulusan, lulus bila ≥ {{ d.result.passMin }})</i></template></td>
            <td class="c">{{ f.max }}</td>
            <td class="c"><b>{{ d.result.values[f.id] ?? '-' }}</b></td>
          </tr>
          <tr v-if="d.result.sholat != null"><td></td><td><b>Jumlah penunjang sholat</b> (Qouly + Fi'liyah)</td><td class="c">100</td><td class="c"><b>{{ d.result.sholat }}</b></td></tr>
        </tbody>
      </table>

      <p class="mpp-advice">
        <template v-if="d.result.passed">Alhamdulillah. Semoga ilmu yang telah diterima menjadi ilmu yang bermanfaat fiddunya hattal akhiroh, dan ananda insyaAllah melanjutkan ke tingkat Marhalah.</template>
        <template v-else>Kepada ananda diberikan nasehat untuk terus belajar dan berupaya menjadi lebih baik dari saat ini. InsyaAllah dapat mengikuti munaqosyah berikutnya.</template>
      </p>

      <div class="mpp-sign">
        <span>Sidoarjo, {{ dateText(d.publishedAt) }}</span>
        <span>Kepala TPQ Amanah</span>
        <SignatureImage v-if="d.kepala?.sig" :sig="d.kepala.sig" :width="140" :height="60" color="#111" :stroke="3" />
        <span v-else class="mpp-blank"></span>
        <b>{{ d.kepala?.name || '(......................)' }}</b>
      </div>
      <p class="mpp-foot">Rincian penilaian pada halaman berikutnya. Keputusan resmi: Surat Keputusan penyelenggara munaqosyah<template v-if="d.hasSk"> (salinan terlampir)</template>.</p>
    </section>

    <!-- 2. Program Inti (Lampiran 3.1) -->
    <section v-if="inti" class="mpp-page">
      <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="mpp-kop" />
      <p class="mpp-code">{{ inti.code }}</p>
      <h2 class="mpp-h2">Formulir Penilaian {{ inti.label }}</h2>
      <p class="mpp-who">Nama peserta: <b>{{ d.santri.name }}</b> <span>Nomor: <b>{{ d.santri.no ?? '-' }}</b></span></p>
      <table class="mpp-table mpp-inti">
        <thead>
          <tr><th rowspan="2">No</th><th rowspan="2">Jenis yang dinilai</th><th colspan="2">Salah Jali</th><th colspan="2">Salah Khofi</th><th rowspan="2">Jumlah pengurangan</th><th rowspan="2">Nilai akhir</th><th rowspan="2">Ket</th></tr>
          <tr><th>Berapa kali</th><th>Jmlh</th><th>Berapa kali</th><th>Jmlh</th></tr>
        </thead>
        <tbody>
          <template v-for="(part, pi) in inti.parts" :key="part.id">
            <tr class="mpp-group"><td colspan="9">{{ String.fromCharCode(65 + pi) }}. {{ part.label }} <span>(nilai maks {{ part.max }})</span></td></tr>
            <tr v-for="(item, ii) in part.items" :key="item">
              <td class="c">{{ itemNo(inti, pi, ii) }}</td>
              <td>{{ item }}</td>
              <template v-if="ii === 0">
                <td class="c" :rowspan="part.items.length">{{ part.mode === 'jk' ? count(inti, part, 'j') : '' }}</td>
                <td class="c" :rowspan="part.items.length">{{ part.mode === 'jk' ? count(inti, part, 'j') * 3 : '' }}</td>
                <td class="c" :rowspan="part.items.length">{{ count(inti, part, 'k') }}</td>
                <td class="c" :rowspan="part.items.length">{{ count(inti, part, 'k') }}</td>
                <td class="c" :rowspan="part.items.length">{{ part.max - partValue(part, entryOf(inti, part)) }}</td>
                <td class="c" :rowspan="part.items.length"><b>{{ partValue(part, entryOf(inti, part)) }}</b></td>
                <td :rowspan="part.items.length" class="mpp-ket">{{ noteOf(inti, part) }}</td>
              </template>
            </tr>
          </template>
          <tr class="mpp-total"><td colspan="7">Jumlah Nilai Keseluruhan</td><td class="c">{{ d.result.values[inti.id] }}</td><td></td></tr>
          <tr class="mpp-total"><td colspan="7">Keterangan</td><td colspan="2" class="c"><s v-if="!d.result.passed">Lulus</s><b v-else>Lulus</b> / <s v-if="d.result.passed">Tidak Lulus</s><b v-else>Tidak Lulus</b></td></tr>
        </tbody>
      </table>
      <p v-if="munaqis(inti)" class="mpp-munaqis">Tim Munaqis: {{ munaqis(inti) }}</p>
    </section>

    <!-- 3. Hafalan + Penunjang sholat -->
    <section class="mpp-page">
      <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="mpp-kop" />
      <template v-for="f in others" :key="f.id">
        <p class="mpp-code">{{ f.code }}</p>
        <h2 class="mpp-h2">Formulir Penilaian {{ f.label }}</h2>
        <table v-if="f.parts[0].mode !== 'items'" class="mpp-table">
          <thead>
            <tr><th>No</th><th>Jenis yang dinilai</th><th>Nilai maks</th><th>Salah Jali (×3)</th><th>Salah Khofi (×1)</th><th>Total salah</th><th>Total nilai</th><th>Ket</th></tr>
          </thead>
          <tbody>
            <tr v-for="(part, pi) in f.parts" :key="part.id">
              <td class="c">{{ pi + 1 }}</td>
              <td>{{ part.label }}</td>
              <td class="c">{{ part.max }}</td>
              <td class="c">{{ count(f, part, 'j') }} = {{ count(f, part, 'j') * 3 }}</td>
              <td class="c">{{ count(f, part, 'k') }} = {{ count(f, part, 'k') }}</td>
              <td class="c">{{ part.max - partValue(part, entryOf(f, part)) }}</td>
              <td class="c"><b>{{ partValue(part, entryOf(f, part)) }}</b></td>
              <td class="mpp-ket">{{ noteOf(f, part) }}</td>
            </tr>
            <tr class="mpp-total"><td colspan="6">Nilai akhir (maks {{ f.max }})</td><td class="c">{{ d.result.values[f.id] }}</td><td></td></tr>
          </tbody>
        </table>
        <table v-else class="mpp-table">
          <thead><tr><th>No</th><th>Jenis yang dinilai</th><th>Kesalahan</th></tr></thead>
          <tbody>
            <tr v-for="(item, ii) in f.parts[0].items" :key="item">
              <td class="c">{{ ii + 1 }}</td><td>{{ item }}</td><td class="c">{{ itemCount(f, ii) || '' }}</td>
            </tr>
            <tr class="mpp-total"><td colspan="2">Nilai akhir (maks {{ f.max }})</td><td class="c">{{ d.result.values[f.id] }}</td></tr>
          </tbody>
        </table>
        <p v-if="munaqis(f)" class="mpp-munaqis">Tim Munaqis: {{ munaqis(f) }}</p>
      </template>
      <p v-if="d.result.sholat != null" class="mpp-sum-line">Jumlah penunjang sholat (Qouly + Fi'liyah): <b>{{ d.result.sholat }}</b> dari 100</p>
      <p class="mpp-foot">Jali = kesalahan yang jelas (dikurangi 3 per kesalahan), Khofi = kesalahan samar (dikurangi 1).</p>
    </section>

    <!-- 4. the original SK -->
    <section v-if="skUrl" class="mpp-page mpp-sk">
      <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="mpp-kop" />
      <h2 class="mpp-h2">Lampiran: Salinan Surat Keputusan</h2>
      <img :src="skUrl" alt="Salinan surat keputusan hasil munaqosyah" />
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import SignatureImage from '@/components/signature/SignatureImage.vue'
import { partValue, testDaysLabel } from '@/utils/munaqosyah'

const props = defineProps({
  d: { type: Object, required: true }, // the private-link result (with template, entries, result, kepala)
  skUrl: { type: String, default: '' },
})

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const dateText = (iso) => {
  const t = iso ? new Date(iso) : new Date()
  const w = new Date(t.getTime() + 7 * 3600 * 1000)
  return `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]} ${w.getUTCFullYear()}`
}
const days = computed(() => testDaysLabel(props.d.testFrom, props.d.testTo))
const paket = computed(() => (props.d.levelLabel || 'Dasar').split(' ')[0].toUpperCase())
const inti = computed(() => props.d.template.forms.find((f) => f.decides))
const others = computed(() => props.d.template.forms.filter((f) => !f.decides))

const entryOf = (f, part) => props.d.entries?.[f.id]?.parts?.[part.id] || {}
const count = (f, part, key) => Number(entryOf(f, part)[key] || 0)
const itemCount = (f, i) => Number(props.d.entries?.[f.id]?.parts?.[f.parts[0].id]?.items?.[i] || 0)
const noteOf = (f, part) => props.d.entries?.[f.id]?.notes?.[part.id] || ''
const munaqis = (f) => props.d.entries?.[f.id]?.munaqis || ''
// running item numbers across the bidang (1–18 on the paper)
function itemNo(form, pi, ii) {
  return form.parts.slice(0, pi).reduce((s, p) => s + p.items.length, 0) + ii + 1
}
</script>

<style scoped>
.mpp { display: grid; gap: 16px; color: #111; font-family: 'Times New Roman', Georgia, serif; font-size: 13px; }
.mpp-page {
  position: relative;
  width: 100%;
  max-width: 794px;
  min-height: 1060px;
  margin: 0 auto;
  padding: 40px 44px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12);
}
/* the TPQ letterhead, as on the LPJ documents, on every page */
.mpp-kop { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 261; margin: 0 0 12px; }
.mpp-title { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: 0.06em; text-align: center; text-decoration: underline; text-underline-offset: 3px; }
.mpp-lead { margin: 18px 0 10px; line-height: 1.6; text-align: justify; }
.mpp-id { display: grid; gap: 6px; margin: 0 0 14px 24px; }
.mpp-id div { display: flex; gap: 8px; }
.mpp-id dt { display: flex; justify-content: space-between; width: 104px; flex: none; }
.mpp-id dt::after { content: ':'; }
.mpp-id dd { margin: 0; font-weight: 700; }
.mpp-verdict { display: flex; align-items: baseline; gap: 16px; margin: 6px 0 16px 24px; }
.mpp-verdict strong { font-size: 20px; letter-spacing: 0.04em; }
.mpp-verdict s, .mpp-total s { color: #777; }
.mpp-table { width: 100%; border-collapse: collapse; margin: 6px 0 4px; }
.mpp-table th, .mpp-table td { border: 1px solid #555; padding: 4px 6px; vertical-align: middle; }
.mpp-table th { background: #eef5f1; font-weight: 700; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.mpp-table .c { text-align: center; }
.mpp-group td { background: #f6f6f2; font-weight: 700; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.mpp-group span { font-weight: 400; font-size: 12px; }
.mpp-total td { font-weight: 700; }
.mpp-ket { font-size: 12px; }
.mpp-sum i { font-size: 11.5px; }
.mpp-advice { margin: 14px 0; line-height: 1.6; }
.mpp-sign { display: grid; justify-items: center; gap: 4px; width: 260px; margin: 22px 0 0 auto; text-align: center; }
.mpp-sign b { padding-top: 2px; border-top: 1px solid #111; min-width: 180px; }
.mpp-blank { display: block; height: 60px; }
.mpp-foot { margin: 22px 0 0; font-size: 11.5px; color: #444; }
.mpp-code { margin: 0; font-size: 12px; }
.mpp-h2 { margin: 2px 0 8px; font-size: 15px; text-align: center; text-decoration: underline; }
.mpp-who { display: flex; justify-content: space-between; margin: 0 0 6px; }
.mpp-munaqis { margin: 4px 0 16px; text-align: right; font-size: 12px; }
.mpp-sum-line { margin: 10px 0 0; }
.mpp-sk img { display: block; max-width: 100%; max-height: 960px; margin: 0 auto; object-fit: contain; }
@media (max-width: 640px) {
  .mpp { overflow-x: auto; }
  .mpp-page { min-width: 680px; padding: 24px; }
}
@media print {
  .mpp { display: block; gap: 0; }
  .mpp-page { box-shadow: none; border-radius: 0; padding: 0; min-height: 0; max-width: none; break-after: page; }
  .mpp-page:last-child { break-after: auto; }
  /* each section must stay on its one A4 sheet, letterhead included (printable 186 x 273 mm) */
  .mpp { font-size: 12.5px; }
  .mpp-kop { margin-bottom: 8px; }
  .mpp-title { font-size: 16px; }
  .mpp-lead { margin: 12px 0 8px; line-height: 1.45; }
  .mpp-id { gap: 3px; margin-bottom: 8px; }
  .mpp-verdict { margin: 4px 0 10px 24px; }
  .mpp-verdict strong { font-size: 17px; }
  .mpp-table { margin: 4px 0 2px; }
  .mpp-table th, .mpp-table td { padding: 3px 6px; line-height: 1.3; }
  .mpp-group span, .mpp-ket { font-size: 11px; }
  .mpp-advice { margin: 10px 0; line-height: 1.45; }
  .mpp-sign { margin-top: 14px; }
  .mpp-foot { margin-top: 12px; font-size: 10px; }
  .mpp-code { font-size: 10.5px; }
  .mpp-h2 { margin: 0 0 5px; font-size: 13px; }
  .mpp-who { margin-bottom: 4px; }
  .mpp-munaqis { margin: 2px 0 8px; font-size: 10.5px; }
  .mpp-sum-line { margin-top: 6px; }
  .mpp-sk img { max-height: 820px; }
}
</style>
