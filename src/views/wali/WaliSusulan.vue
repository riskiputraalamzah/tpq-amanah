<template>
  <div class="wsu" :data-unsaved="drawn ? '1' : null">
    <!-- The wali's answer about the retake; "ikut" is a statement read here and signed with a drawn signature -->
    <router-link :to="`/wali/santri/${santriId}/kegiatan`" class="w-back">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
      Kegiatan ananda
    </router-link>
    <h1 class="w-title">Ujian susulan</h1>

    <PageSkeleton v-if="loading" :rows="5" label="Memuat konfirmasi susulan" />
    <p v-else-if="loadError" class="w-note is-danger" role="alert">{{ loadError }}</p>

    <template v-else-if="d">
      <p class="wsu-who"><strong>{{ d.santri.name }}</strong><span>{{ d.activity.title }}</span></p>

      <section v-if="r.note || r.advice" class="w-card wsu-info">
        <p v-if="r.note">{{ r.note }}</p>
        <div v-if="r.advice" class="wsu-advice">
          <small>Saran ustadz/ustadzah</small>
          <strong v-if="r.advice.label">{{ r.advice.label }}</strong>
          <span v-if="r.advice.note">{{ r.advice.note }}</span>
        </div>
      </section>

      <p v-if="r.enrolled" class="wsu-done" role="status">Alhamdulillah, ananda sudah didaftarkan di <strong>{{ r.enrolled }}</strong>.</p>

      <!-- signed -->
      <section v-if="r.signed && !editing" class="w-card wsu-signed" role="status">
        <span class="wsu-check" aria-hidden="true">✓</span>
        <h2>Surat pernyataan sudah ditandatangani</h2>
        <p>Oleh {{ r.signed.by }}, {{ when(r.signed.at) }}.</p>
        <router-link :to="`/wali/surat-susulan/${activityId}/${santriId}`" class="w-btn w-btn-primary">Lihat / unduh surat</router-link>
        <button v-if="r.open" type="button" class="wsu-link" @click="edit">Ubah jawaban</button>
      </section>

      <!-- answered "belum" / "tanya" -->
      <section v-else-if="r.answer && r.answer.value !== 'ikut' && !editing" class="w-card wsu-signed" role="status">
        <h2>Jawaban sudah diterima</h2>
        <p><strong>{{ r.answer.label }}</strong></p>
        <p v-if="r.answer.note" class="wsu-quote">“{{ r.answer.note }}”</p>
        <div v-if="r.reply" class="wsu-advice wsu-reply">
          <small>Jawaban {{ r.reply.by || 'ustadz/ustadzah' }}</small>
          <span>{{ r.reply.text }}</span>
        </div>
        <button v-if="r.open" type="button" class="wsu-link" @click="edit">Ubah jawaban</button>
      </section>

      <form v-else-if="r.open" class="wsu-form" @submit.prevent="submit">
        <div v-if="r.reply && !r.signed" class="wsu-advice wsu-reply">
          <small>Jawaban {{ r.reply.by || 'ustadz/ustadzah' }}</small>
          <span>{{ r.reply.text }}</span>
        </div>
        <fieldset>
          <legend>Apakah ananda akan ikut ujian susulan?</legend>
          <label v-for="o in r.options" :key="o.value" class="wsu-choice" :class="{ 'is-on': value === o.value }">
            <input v-model="value" type="radio" name="wsu-value" :value="o.value" />
            <span>{{ o.label }}</span>
          </label>
        </fieldset>

        <template v-if="value === 'ikut'">
          <section class="wsu-letter" aria-labelledby="wsu-letter-title">
            <img src="/kop-surat-pdf.jpg" alt="Kop surat TPQ Amanah Sawotratap - Gedangan" />
            <h2 id="wsu-letter-title">Surat Pernyataan Persetujuan Ujian Susulan Munaqosyah</h2>
            <p>Saya, wali dari ananda <strong>{{ d.santri.name }}</strong><template v-if="d.santri.no != null"> (nomor peserta {{ d.santri.no }})</template>, dengan ini menyatakan:</p>
            <ol>
              <li v-for="(point, i) in d.letter.points" :key="i">{{ point }}</li>
            </ol>
            <p>Demikian pernyataan ini saya buat dengan sadar dan tanpa paksaan.</p>
          </section>

          <label class="wsu-agree">
            <input v-model="agree" type="checkbox" />
            <span>Saya sudah membaca dan menyetujui pernyataan di atas</span>
          </label>

          <label class="wsu-label" for="wsu-name">Nama lengkap penanda tangan</label>
          <input id="wsu-name" v-model="name" class="w-input" maxlength="80" autocomplete="name" />

          <span class="wsu-label">Tanda tangan</span>
          <div v-if="d.signature && !redraw" class="wsu-saved">
            <SignatureImage :sig="d.signature" :width="220" :height="100" color="#1f3b8f" label="Tanda tangan tersimpan" />
            <small>Tanda tangan digital Bapak/Ibu yang tersimpan</small>
            <button type="button" class="wsu-link" @click="redraw = true">Gambar ulang</button>
          </div>
          <template v-else>
            <p class="w-help">{{ d.signature ? 'Gambar tanda tangan yang baru.' : 'Belum ada tanda tangan digital. Gambar di sini dengan jari; sekaligus tersimpan di menu Akun › Tanda tangan saya.' }}</p>
            <SignaturePad ref="pad" v-model="drawn" />
            <div class="wsu-padtools">
              <button type="button" class="wsu-link" @click="pad?.clear()">Hapus coretan</button>
              <button v-if="d.signature" type="button" class="wsu-link" @click="useSaved">Pakai yang tersimpan</button>
            </div>
          </template>
        </template>

        <template v-if="value">
          <label class="wsu-label" for="wsu-note">{{ value === 'tanya' ? 'Pertanyaan Bapak/Ibu' : 'Pesan untuk ustadz/ustadzah (boleh dikosongkan)' }}</label>
          <textarea id="wsu-note" v-model="note" class="w-input" rows="3" maxlength="600"></textarea>
        </template>

        <p v-if="error" class="w-note is-danger" role="alert">{{ error }}</p>
        <button type="submit" class="w-btn w-btn-primary wsu-send" :disabled="busy || !!missing">
          {{ busy ? 'Mengirim…' : value === 'ikut' ? 'Tanda tangani & kirim' : 'Kirim jawaban' }}
        </button>
        <p v-if="missing && value" class="w-help wsu-missing">{{ missing }}</p>
      </form>

      <p v-else-if="!r.enrolled" class="w-note">Konfirmasi sudah ditutup. Hubungi ustadz/ustadzah bila ingin menyampaikan jawaban.</p>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import SignaturePad from '@/components/signature/SignaturePad.vue'
import SignatureImage from '@/components/signature/SignatureImage.vue'

const route = useRoute()
const santriId = String(route.params.santriId)
const activityId = String(route.params.activityId)
const url = `/wali/santri/${santriId}/susulan/${activityId}`

const loading = ref(true)
const loadError = ref('')
const d = ref(null)
const r = computed(() => d.value?.retake || {})
const editing = ref(false)
const value = ref('')
const note = ref('')
const name = ref('')
const agree = ref(false)
const redraw = ref(false)
const drawn = ref(null)
const pad = ref(null)
const busy = ref(false)
const error = ref('')

const when = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
const hasSignature = computed(() => (d.value?.signature && !redraw.value ? true : !!drawn.value))
// what still stands between the wali and the send button
const missing = computed(() => {
  if (!value.value) return 'Pilih salah satu jawaban.'
  if (value.value === 'tanya') return note.value.trim().length < 3 ? 'Tulis pertanyaannya dulu.' : ''
  if (value.value !== 'ikut') return ''
  if (!agree.value) return 'Centang persetujuan pernyataan.'
  if (name.value.trim().length < 3) return 'Tulis nama lengkap penanda tangan.'
  return hasSignature.value ? '' : 'Gambar tanda tangan di kotak.'
})

// a note belongs to the answer it was written with
function prefill() {
  const answer = r.value.answer
  value.value = answer?.value || ''
  note.value = answer && answer.value !== 'ikut' ? answer.note || '' : ''
  name.value = d.value.wali.name || ''
  agree.value = false
  redraw.value = false
  drawn.value = null
  // a yes recorded earlier (by phone, or before signing was asked): straight to the signature
}
function edit() {
  prefill()
  note.value = ''
  editing.value = true
}
function useSaved() {
  redraw.value = false
  drawn.value = null
}

async function load() {
  try {
    const { data } = await api.get(url, { cache: false })
    d.value = data
    prefill()
  } catch (err) {
    loadError.value = err.response?.data?.error || 'Belum bisa dimuat. Coba lagi.'
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (missing.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } =
      value.value === 'ikut'
        ? await api.post(`${url}/sign`, { agree: agree.value, version: d.value.version, name: name.value, note: note.value, signature: d.value.signature && !redraw.value ? null : drawn.value })
        : await api.put(url, { value: value.value, note: note.value })
    d.value = data
    prefill()
    editing.value = false
    await nextTick()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    const message = err.response?.data?.error || 'Belum terkirim. Coba lagi.'
    // the teacher changed the statement meanwhile: show the new one, to be read again
    if (err.response?.data?.code === 'CHANGED') {
      await load()
      value.value = 'ikut'
    }
    error.value = message
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.wsu { display: grid; gap: 12px; padding-bottom: 24px; }
.wsu > * { min-width: 0; }
.wsu p { margin: 0; line-height: 1.55; }
.wsu-who { display: grid; }
.wsu-who strong { font-size: 1.15rem; }
.wsu-who span { color: #5b6b62; font-size: 0.86rem; }
.wsu-info { display: grid; gap: 10px; }
.wsu-info p { white-space: pre-line; }
.wsu-advice { display: grid; gap: 2px; padding: 12px 14px; border-radius: 14px; background: #e3f1ea; color: #0a5c40; }
.wsu-advice small { font-size: 0.76rem; font-weight: 700; }
.wsu-advice span { white-space: pre-line; overflow-wrap: anywhere; }
.wsu-reply { border-left: 4px solid #0a5c40; text-align: left; }
.wsu-done { padding: 12px 14px; border-radius: 14px; background: #e3f1ea; color: #0a5c40; }
.wsu-signed { display: grid; justify-items: center; gap: 8px; text-align: center; }
.wsu-signed h2 { margin: 0; font-size: 1.1rem; }
.wsu-signed .w-btn { text-decoration: none; }
.wsu-check { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: #0a5c40; color: #fff; font-size: 1.8rem; font-weight: 700; }
.wsu-quote { color: #7c3a0d; font-style: italic; white-space: pre-line; }
.wsu-link { min-height: 44px; border: 0; background: none; color: #0a5c40; font-weight: 700; text-decoration: underline; cursor: pointer; }
.wsu-form { display: grid; gap: 10px; }
.wsu-form fieldset { display: grid; gap: 8px; margin: 0; padding: 0; border: 0; }
.wsu-form legend { margin-bottom: 8px; padding: 0; font-weight: 700; }
.wsu-choice,
.wsu-agree { display: flex; align-items: center; gap: 12px; min-height: 54px; padding: 8px 14px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 14px; background: #fff; font-weight: 700; cursor: pointer; }
.wsu-choice.is-on { border-color: #0a5c40; background: #e3f1ea; }
.wsu-choice input,
.wsu-agree input { width: 22px; height: 22px; flex: none; accent-color: #0a5c40; }
.wsu-letter { display: grid; gap: 8px; padding: 14px; border: 1px solid #d8d2c2; border-radius: 12px; background: #fff; color: #111; font-family: 'Times New Roman', Georgia, serif; font-size: 1rem; }
.wsu-letter img { display: block; width: 100%; height: auto; aspect-ratio: 1600 / 261; }
.wsu-letter h2 { margin: 4px 0; font-size: 1rem; font-weight: 700; text-align: center; text-transform: uppercase; }
.wsu-letter ol { display: grid; gap: 6px; margin: 0; padding-left: 22px; list-style: decimal; }
.wsu-label { margin-top: 4px; font-size: 0.88rem; font-weight: 700; }
.wsu-saved { display: grid; justify-items: center; gap: 4px; padding: 12px; border: 2px solid #9fd9bd; border-radius: 18px; background: #fff; }
.wsu-saved small { color: #5b6b62; }
.wsu-padtools { display: flex; justify-content: space-between; gap: 8px; }
.wsu-send { min-height: 52px; }
.wsu-missing { text-align: center; }
</style>
