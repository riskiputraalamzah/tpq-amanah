<template>
  <!-- Surat Pernyataan of the wali for the retake, on the TPQ letterhead (A4). Unsigned: an example, marked so. -->
  <article class="spl" aria-label="Surat pernyataan ujian susulan">
    <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" class="spl-kop" />
    <h1>SURAT PERNYATAAN PERSETUJUAN<br />UJIAN SUSULAN MUNAQOSYAH</h1>
    <p v-if="!letter.signed" class="spl-example">CONTOH · belum ditandatangani</p>

    <p>Yang bertanda tangan di bawah ini:</p>
    <dl>
      <div><dt>Nama</dt><dd>{{ letter.wali.name || DOTS }}</dd></div>
      <div><dt>Hubungan</dt><dd>{{ relation }}</dd></div>
      <div><dt>No. WhatsApp</dt><dd>{{ letter.wali.phone || DOTS }}</dd></div>
    </dl>
    <p>wali dari santri:</p>
    <dl>
      <div><dt>Nama</dt><dd>{{ letter.santri.name }}</dd></div>
      <div><dt>No. Peserta</dt><dd>{{ letter.santri.no ?? '–' }}</dd></div>
      <div v-if="level"><dt>Jilid</dt><dd>{{ level }}</dd></div>
      <div><dt>Kegiatan</dt><dd>{{ letter.activityTitle }}</dd></div>
    </dl>
    <p>dengan ini menyatakan:</p>
    <ol>
      <li v-for="(point, i) in letter.points" :key="i">{{ point }}</li>
    </ol>
    <p>Demikian pernyataan ini saya buat dengan sadar dan tanpa paksaan, untuk dipergunakan sebagaimana mestinya.</p>

    <div class="spl-signs">
      <div>
        <span>Mengetahui,</span>
        <span>Kepala TPQ Amanah</span>
        <SignatureImage v-if="letter.signed && letter.kepala?.sig" :sig="letter.kepala.sig" :width="150" :height="62" color="#111" :stroke="3" label="Tanda tangan Kepala TPQ" />
        <i v-else class="spl-blank"></i>
        <b>{{ letter.kepala?.name || DOTS }}</b>
      </div>
      <div>
        <span>Sidoarjo, {{ signedDay || DOTS }}</span>
        <span>Wali santri</span>
        <SignatureImage v-if="letter.signed && letter.sig" :sig="letter.sig" :width="150" :height="62" color="#111" :stroke="5" label="Tanda tangan wali santri" />
        <i v-else class="spl-blank"></i>
        <b>{{ letter.wali.name || DOTS }}</b>
      </div>
    </div>

    <p v-if="letter.signed" class="spl-proof">Disetujui dan ditandatangani lewat portal wali TPQ Amanah pada {{ signedAt }} WIB, atas akun WhatsApp {{ letter.wali.phone }}.</p>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import SignatureImage from '@/components/signature/SignatureImage.vue'

const props = defineProps({ letter: { type: Object, required: true } })
const DOTS = '........................'
const relation = computed(() => ({ ayah: 'Ayah', ibu: 'Ibu' })[props.letter.wali.relation] || 'Wali')
const level = computed(() => {
  const c = String(props.letter.santri.classId || '')
  return c === '7' ? 'Marhalah' : c ? c : ''
})
const jakarta = (opts) => (props.letter.signedAt ? new Date(props.letter.signedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', ...opts }) : '')
const signedDay = computed(() => jakarta({ day: 'numeric', month: 'long', year: 'numeric' }))
const signedAt = computed(() => jakarta({ day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))
</script>

<style scoped>
.spl { width: 100%; max-width: 794px; min-height: 1060px; margin: 0 auto; padding: 40px 52px; background: #fff; color: #111; font-family: 'Times New Roman', Georgia, serif; font-size: 14.5px; line-height: 1.55; border-radius: 6px; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12); }
.spl-kop { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 261; margin: 0 0 14px; }
.spl h1 { margin: 0 0 16px; font-size: 16.5px; font-weight: 700; line-height: 1.4; letter-spacing: 0.04em; text-align: center; }
.spl p { margin: 8px 0; text-align: justify; }
.spl .spl-example { margin: -8px 0 12px; color: #b42318; font-weight: 700; text-align: center; letter-spacing: 0.08em; }
.spl dl { display: grid; gap: 2px; margin: 4px 0 10px 28px; }
.spl dl div { display: flex; gap: 8px; }
.spl dt { display: flex; justify-content: space-between; width: 112px; flex: none; }
.spl dt::after { content: ':'; }
.spl dd { margin: 0; font-weight: 700; overflow-wrap: anywhere; }
.spl ol { margin: 6px 0 10px; padding-left: 28px; list-style: decimal; }
.spl li { margin-bottom: 4px; padding-left: 4px; text-align: justify; break-inside: avoid; }
.spl-signs { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 26px; text-align: center; break-inside: avoid; }
.spl-signs > div { display: grid; justify-items: center; align-content: start; gap: 2px; }
.spl-signs b { min-width: 180px; padding-top: 2px; border-top: 1px solid #111; }
.spl-blank { display: block; height: 62px; }
.spl .spl-proof { margin-top: 28px; padding-top: 8px; border-top: 1px dashed #999; color: #444; font-size: 11.5px; text-align: left; }
@media (max-width: 640px) {
  .spl { min-width: 640px; padding: 28px 32px; }
}
@media print {
  .spl { min-width: 0; max-width: none; min-height: 0; padding: 0; border-radius: 0; box-shadow: none; font-size: 12.5px; line-height: 1.45; }
  .spl h1 { font-size: 15px; }
  .spl-signs { margin-top: 18px; }
  .spl .spl-proof { margin-top: 18px; font-size: 10px; }
}
</style>
