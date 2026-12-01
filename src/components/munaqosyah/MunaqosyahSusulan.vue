<template>
  <!-- "Konfirmasi susulan" for the teacher: open the question, see the wali's answers, remind, close, then enroll -->
  <div class="mqx">
    <template v-if="!targets.length">
      <p v-if="enrolledCount" class="mq-done">✓ Semua santri yang belum lulus sudah diikutkan ujian susulan.</p>
    </template>

    <template v-else-if="!confirm">
      <p>{{ targets.length }} santri belum lulus. Tanyakan dulu ke wali apakah ananda ikut <strong>ujian susulan</strong>.</p>
      <button type="button" class="kg-btn kg-btn-primary mq-wide" :disabled="busy" @click="openSheet">Buka konfirmasi susulan</button>
    </template>

    <template v-else>
      <div class="mqx-head">
        <strong>Konfirmasi susulan</strong>
        <span class="kg-pill" :class="confirm.open ? 'is-ok' : 'is-idle'">{{ confirm.open ? 'Dibuka' : 'Ditutup' }}</span>
      </div>
      <p v-if="confirm.note" class="mqx-note">{{ confirm.note }}</p>

      <div class="mqx-tiles">
        <div v-for="t in tiles" :key="t.key" :class="`is-${t.key || 'none'}`"><strong>{{ t.count }}</strong><span>{{ t.label }}</span></div>
      </div>

      <ul class="mqx-list">
        <li v-for="r in targets" :key="r.santriId">
          <div class="mqx-row">
            <span class="mq-no">{{ r.pesertaNo ?? '–' }}</span>
            <strong>{{ r.name }}</strong>
            <span class="kg-pill" :class="answered(r) ? 'is-ok' : TONE[stateOf(r)]">{{ answered(r) ? 'Sudah dibalas' : PILL[stateOf(r)] }}</span>
          </div>
          <p v-if="r.retake.answer?.note" class="mqx-quote">“{{ r.retake.answer.note }}”</p>
          <p v-for="(x, i) in r.retake.replies || []" :key="i" class="mqx-reply">
            <small>Dibalas {{ x.by }} · {{ when(x.at) }}</small>
            <span>{{ x.text }}</span>
          </p>
          <small>{{ answerLine(r) }}</small>
          <small v-if="r.retake.advice">Saran: {{ [r.retake.advice.label, r.retake.advice.note].filter(Boolean).join('. ') }}</small>
          <div class="mqx-actions">
            <button v-if="canReply(r)" type="button" class="kg-btn kg-btn-sm kg-btn-primary" :aria-label="`Balas wali ${r.name}`" @click="openReply(r)">Balas</button>
            <button type="button" class="kg-btn kg-btn-sm" @click="openRecord(r)">Catat jawaban</button>
            <button v-if="confirm.open && r.resultToken" type="button" class="kg-btn kg-btn-sm" :aria-label="`Salin pesan susulan untuk wali ${r.name}`" @click="copy(r)">Salin pesan</button>
            <button v-if="!r.waliCount" type="button" class="kg-btn kg-btn-sm" :aria-label="`Tautkan nomor wali ${r.name}`" @click="linkFor = { santriId: r.santriId, name: r.name }">Tautkan nomor</button>
            <router-link :to="letterUrl(r)" class="kg-btn kg-btn-sm mqx-letter" :aria-label="`${r.retake.signed ? 'Lihat surat' : 'Contoh surat'} ${r.name}`">{{ r.retake.signed ? 'Lihat surat' : 'Contoh surat' }}</router-link>
          </div>
        </li>
      </ul>

      <div class="mqx-buttons">
        <button v-if="confirm.open && silent.length" type="button" class="kg-btn" :disabled="busy" @click="remind">Ingatkan yang belum menjawab ({{ silent.length }})</button>
        <button type="button" class="kg-btn" :disabled="busy" @click="openSheet">{{ confirm.open ? 'Ubah catatan & saran' : 'Buka lagi' }}</button>
        <button v-if="confirm.open" type="button" class="mq-link is-danger" :disabled="busy" @click="close">Tutup konfirmasi</button>
      </div>

      <!-- once the centre has given a date -->
      <div class="mqx-enroll">
        <strong>Setelah jadwal dari pusat keluar</strong>
        <p v-if="unsigned" class="kg-note is-warn">{{ unsigned }} santri walinya setuju tetapi <strong>belum tanda tangan</strong> di portal wali, jadi belum bisa diikutkan.</p>
        <p v-if="!agreed.length">Belum ada wali yang menandatangani surat pernyataan.</p>
        <template v-else-if="data.otherMunaqosyah.length">
          <label class="sr-only" for="mqx-next">Kegiatan ujian susulan</label>
          <select id="mqx-next" v-model="target" class="kg-input">
            <option value="" disabled>Pilih kegiatan ujian susulan…</option>
            <option v-for="o in data.otherMunaqosyah" :key="o.id" :value="o.id">{{ o.title }}<template v-if="o.date"> · {{ o.date }}</template></option>
          </select>
          <button type="button" class="kg-btn kg-btn-primary mq-wide" :disabled="busy || !target" @click="enroll">Ikutkan yang sudah tanda tangan ({{ agreed.length }})</button>
        </template>
        <p v-else class="kg-note is-warn">Buat dulu kegiatan susulannya di <router-link to="/dashboard/munaqosyah">menu Munaqosyah</router-link>, lalu kembali ke sini.</p>
      </div>
    </template>

    <!-- the signed statements of those already enrolled -->
    <p v-if="enrolledSigned.length" class="mqx-letters">
      Surat pernyataan:
      <router-link v-for="r in enrolledSigned" :key="r.santriId" :to="letterUrl(r)">{{ r.name }}</router-link>
    </p>

    <LinkWaliSheet v-if="linkFor" :santri="linkFor" @close="linkFor = null" @linked="linked" />

    <!-- sheet: open / edit the question -->
    <Teleport to="body">
      <div v-if="form" class="kg-overlay" @click.self="form = null">
        <form class="kg-sheet kg-sheet-lg" role="dialog" aria-modal="true" aria-labelledby="mqx-open-title" @submit.prevent="submitOpen">
          <header class="kg-sheet-head">
            <h3 id="mqx-open-title">{{ confirm?.open ? 'Ubah catatan & saran' : 'Buka konfirmasi susulan' }}</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="form = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <div class="kg-field">
              <label class="kg-label" for="mqx-note">Catatan untuk wali</label>
              <textarea id="mqx-note" v-model="form.note" class="kg-input" rows="3" maxlength="600" placeholder="Contoh: Jadwal menunggu info dari pusat, biaya menyusul."></textarea>
            </div>
            <div class="kg-field">
              <label class="kg-label" for="mqx-points">Isi surat pernyataan yang ditandatangani wali (satu baris = satu poin)</label>
              <textarea id="mqx-points" v-model="form.points" class="kg-input mqx-points" rows="7" maxlength="3600"></textarea>
              <span class="mq-hint">Nomor urut ditambahkan otomatis. Paling banyak 12 poin. Surat yang sudah ditandatangani tidak berubah.</span>
            </div>
            <span class="kg-label">Saran ustadz/ustadzah per santri (boleh dikosongkan)</span>
            <div v-for="r in targets" :key="r.santriId" class="mqx-advice">
              <strong>{{ r.name }}</strong>
              <select v-model="form.advice[r.santriId].value" class="kg-input" :aria-label="`Saran untuk ${r.name}`">
                <option value="">Tanpa saran</option>
                <option value="siap">Siap ikut susulan</option>
                <option value="perkuat">Disarankan memperkuat dulu</option>
              </select>
              <textarea v-model="form.advice[r.santriId].note" class="kg-input mqx-long" rows="3" maxlength="600" :aria-label="`Penjelasan saran untuk ${r.name}`" placeholder="Penjelasan, contoh: kurang 2 poin lagi, perbanyak latihan Fashohah"></textarea>
              <small class="mqx-count">{{ (form.advice[r.santriId].note || '').length }}/600</small>
            </div>
            <label class="kg-check">
              <input v-model="form.sendWa" type="checkbox" />
              Kirim WA ke wali tertaut yang belum ditanya ({{ toInvite }} santri)
            </label>
            <p class="mq-hint">WA dikirim 2 menit lagi (21.00–06.30 ditahan sampai pagi). Wali yang belum tertaut: gunakan “Salin pesan”.</p>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button type="button" class="kg-btn" @click="form = null">Batal</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy">{{ busy ? 'Menyimpan…' : confirm?.open ? 'Simpan' : 'Buka konfirmasi' }}</button>
          </footer>
        </form>
      </div>
    </Teleport>

    <!-- sheet: the teacher answers what the wali wrote; the bot sends it -->
    <Teleport to="body">
      <div v-if="rep" class="kg-overlay" @click.self="rep = null">
        <form class="kg-sheet" role="dialog" aria-modal="true" aria-labelledby="mqx-rep-title" @submit.prevent="submitReply">
          <header class="kg-sheet-head">
            <h3 id="mqx-rep-title">Balas wali · {{ rep.name }}</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="rep = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <p v-if="rep.question" class="mqx-quote">“{{ rep.question }}”</p>
            <div class="kg-field">
              <label class="kg-label" for="mqx-rep-text">Balasan</label>
              <textarea id="mqx-rep-text" v-model="rep.text" class="kg-input mqx-long" rows="4" maxlength="600"></textarea>
              <small class="mqx-count">{{ rep.text.length }}/600</small>
            </div>
            <p class="mq-hint">
              <template v-if="rep.waliCount">Dikirim WA bot ke wali tertaut 2 menit lagi (21.00–06.30 ditahan sampai pagi), beserta link untuk tanda tangan atau bertanya lagi.</template>
              <template v-else>Wali belum tertaut: balasan disimpan, lalu teksnya disalin untuk Antum kirim sendiri.</template>
              Balasan juga tampil di halaman hasil dan portal wali.
            </p>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button type="button" class="kg-btn" @click="rep = null">Batal</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy || rep.text.trim().length < 3">{{ busy ? 'Mengirim…' : rep.waliCount ? 'Kirim balasan' : 'Simpan & salin' }}</button>
          </footer>
        </form>
      </div>
    </Teleport>

    <!-- sheet: an answer given by phone or in person -->
    <Teleport to="body">
      <div v-if="rec" class="kg-overlay" @click.self="rec = null">
        <form class="kg-sheet" role="dialog" aria-modal="true" aria-labelledby="mqx-rec-title" @submit.prevent="submitRecord">
          <header class="kg-sheet-head">
            <h3 id="mqx-rec-title">Jawaban · {{ rec.name }}</h3>
            <button type="button" class="kg-close" aria-label="Tutup" @click="rec = null">×</button>
          </header>
          <div class="kg-sheet-body">
            <p class="mq-hint">Untuk wali yang menjawab lewat telepon atau langsung. Jawaban “ikut” tetap perlu tanda tangan wali di portal.</p>
            <p v-if="rec.saved && rec.signed && rec.value !== 'ikut'" class="kg-note is-warn">Surat pernyataan yang sudah ditandatangani akan menjadi batal.</p>
            <label v-for="o in CHOICES" :key="o.value" class="mqx-choice">
              <input v-model="rec.value" type="radio" name="mqx-value" :value="o.value" @change="pickRecord" />
              <span>{{ o.label }}</span>
            </label>
            <div class="kg-field">
              <label class="kg-label" for="mqx-rec-note">Keterangan{{ rec.value === 'tanya' ? '' : ' (opsional)' }}</label>
              <textarea id="mqx-rec-note" v-model="rec.note" class="kg-input mqx-long" rows="3" maxlength="600"></textarea>
            </div>
            <p v-if="formError" class="kg-note is-danger" role="alert">{{ formError }}</p>
          </div>
          <footer class="kg-sheet-foot">
            <button type="button" class="kg-btn" @click="rec = null">Batal</button>
            <button type="submit" class="kg-btn kg-btn-primary" :disabled="busy">Simpan</button>
          </footer>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '@/services/api'
import { useDialog } from '@/composables/useDialog'
import { useToast } from '@/composables/useToast'
import { copyText, susulanMessage } from '@/utils/munaqosyah'
import LinkWaliSheet from '@/components/santri/LinkWaliSheet.vue'

const props = defineProps({
  activityId: { type: String, required: true },
  data: { type: Object, required: true }, // the munaqosyah overview
})
const emit = defineEmits(['data'])

const { ask } = useDialog()
const toast = useToast()
const busy = ref(false)
const form = ref(null)
const rec = ref(null)
const rep = ref(null)
const linkFor = ref(null)
const formError = ref('')
const target = ref('')

// a yes counts once the statement is signed
const stateOf = (r) => (r.retake.signed ? 'ttd' : r.retake.answer?.value === 'ikut' ? 'setuju' : r.retake.answer?.value || '')
const SHORT = { ttd: 'Sudah TTD', setuju: 'Belum TTD', belum: 'Belum dulu', tanya: 'Bertanya', '': 'Menunggu' }
const PILL = { ...SHORT, ttd: 'Ikut · TTD ✓', setuju: 'Setuju, belum TTD' }
const TONE = { ttd: 'is-ok', setuju: 'is-warn', belum: 'is-idle', tanya: 'is-warn', '': 'is-info' }
const CHOICES = [
  { value: 'ikut', label: 'Ya, ananda ikut susulan' },
  { value: 'belum', label: 'Belum dulu, ingin belajar lagi' },
  { value: 'tanya', label: 'Ingin bertanya dulu' },
  { value: '', label: 'Belum ada jawaban (hapus)' },
]
const VIA = { link: 'lewat link', portal: 'lewat portal wali', guru: 'dicatat' }

const confirm = computed(() => props.data.retakeConfirm)
const notPassed = computed(() => props.data.participants.filter((r) => r.status === 'tidak_lulus'))
const targets = computed(() => notPassed.value.filter((r) => r.followUp?.kind !== 'ulang'))
const enrolledCount = computed(() => notPassed.value.length - targets.value.length)
const agreed = computed(() => targets.value.filter((r) => r.retake.signed))
const unsigned = computed(() => targets.value.filter((r) => stateOf(r) === 'setuju').length)
const silent = computed(() => targets.value.filter((r) => (!r.retake.answer || stateOf(r) === 'setuju') && r.waliCount))
const enrolledSigned = computed(() => notPassed.value.filter((r) => r.followUp?.kind === 'ulang' && r.retake.signed))
const letterUrl = (r) => `/munaqosyah/surat/${props.activityId}/${r.santriId}`
const toInvite = computed(() => targets.value.filter((r) => !r.retake.invitedAt && r.waliCount).length)
const tiles = computed(() =>
  ['ttd', 'setuju', 'belum', 'tanya', ''].map((key) => ({ key, label: SHORT[key], count: targets.value.filter((r) => stateOf(r) === key).length })),
)

const when = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
function answerLine(r) {
  const a = r.retake.answer
  if (a) {
    const signed = r.retake.signed ? ` · tanda tangan ${when(r.retake.signed.at)}` : !r.waliCount && a.value === 'ikut' ? ' · wali belum tertaut' : ''
    return `${a.via === 'guru' ? `${VIA.guru} ${a.by}` : `${a.by} ${VIA[a.via] || ''}`} · ${when(a.at)}${signed}`
  }
  if (!r.waliCount) return 'Wali belum tertaut: tautkan nomornya agar bisa tanda tangan'
  if (r.retake.remindedAt) return `Diingatkan ${when(r.retake.remindedAt)}`
  if (r.retake.invitedAt) return `WA terkirim ke antrean ${when(r.retake.invitedAt)}`
  return 'Belum dikirimi WA'
}

async function run(request, okText) {
  busy.value = true
  formError.value = ''
  try {
    const { data } = await request()
    emit('data', data)
    if (okText) toast.success(typeof okText === 'function' ? okText(data) : okText)
    return true
  } catch (err) {
    formError.value = err.response?.data?.error || 'Belum tersimpan. Coba lagi.'
    if (!form.value && !rec.value && !rep.value) toast.error(formError.value)
    return false
  } finally {
    busy.value = false
  }
}
const base = () => `/munaqosyah/${props.activityId}`
// a number was just linked: show it, and offer to send the question to it
async function linked() {
  try {
    const { data } = await api.get(base(), { cache: false })
    emit('data', data)
    if (data.retakeConfirm?.open) toast.info('Tekan “Ingatkan” agar link konfirmasi susulan terkirim ke nomor itu.')
  } catch {
    /* the next visit shows it */
  }
}

function openSheet() {
  formError.value = ''
  form.value = {
    note: confirm.value ? confirm.value.note : 'Jadwal ujian susulan menunggu info dari pusat.',
    sendWa: true,
    points: (props.data.retakePoints || []).join('\n'),
    advice: Object.fromEntries(targets.value.map((r) => [r.santriId, { value: r.retake.advice?.value || '', note: r.retake.advice?.note || '' }])),
  }
}
async function submitOpen() {
  const okText = (d) => (d.wa?.queued ? `Tersimpan. ${d.wa.queued} WA diantrekan.` : 'Tersimpan.')
  if (await run(() => api.post(`${base()}/susulan`, form.value), okText)) form.value = null
}
function openRecord(r) {
  if (!confirm.value) return
  formError.value = ''
  rec.value = { santriId: r.santriId, name: r.name, value: r.retake.answer?.value || 'ikut', note: r.retake.answer?.note || '', saved: r.retake.answer, signed: !!r.retake.signed }
}
// a note belongs to the answer it was written with
function pickRecord() {
  const { saved, value, note } = rec.value
  if (!saved?.note) return
  if (value !== saved.value && note === saved.note) rec.value.note = ''
  else if (value === saved.value && !note) rec.value.note = saved.note
}
async function submitRecord() {
  const { santriId, value, note } = rec.value
  if (await run(() => api.put(`${base()}/susulan/${santriId}`, { value, note }), 'Jawaban dicatat')) rec.value = null
}
// a wali who wrote something (a question above all) can be answered
const canReply = (r) => !!confirm.value && !!r.retake.answer?.note
// the latest reply came after the latest answer
const answered = (r) => {
  const last = (r.retake.replies || []).slice(-1)[0]
  return stateOf(r) === 'tanya' && !!last && (!r.retake.answer?.at || last.at >= r.retake.answer.at)
}
function openReply(r) {
  formError.value = ''
  rep.value = { santriId: r.santriId, name: r.name, question: r.retake.answer?.note || '', waliCount: r.waliCount, text: '' }
}
async function submitReply() {
  const { santriId, name, text } = rep.value
  let out = null
  const ok = await run(async () => {
    const res = await api.post(`${base()}/susulan/${santriId}/balas`, { text })
    out = res.data
    return res
  })
  if (!ok) return
  rep.value = null
  if (out.wa?.queued) toast.success(`Balasan untuk wali ${name} diantrekan ke ${out.wa.queued} nomor`)
  else if (out.text && (await copyText(out.text))) toast.success(`Balasan disimpan dan disalin. Kirim ke wali ${name} lewat WA.`)
  else toast.info('Balasan disimpan. Wali belum tertaut.')
}
async function copy(r) {
  const url = `${props.data.siteUrl}/munaqosyah/hasil/${r.resultToken}?susulan=1`
  const advice = r.retake.advice ? [r.retake.advice.label, r.retake.advice.note].filter(Boolean).join('. ') : ''
  if (await copyText(susulanMessage(props.data.activity.title, r.name, confirm.value.note, advice, url))) toast.success(`Pesan untuk wali ${r.name} disalin`)
  else toast.error('Gagal menyalin.')
}
async function remind() {
  if (!(await ask({ title: 'Ingatkan yang belum menjawab?', message: `WA pengingat untuk wali ${silent.value.map((r) => r.name).join(', ')}.`, confirmText: 'Kirim pengingat' }))) return
  await run(() => api.post(`${base()}/susulan/remind`), (d) => `${d.wa.queued} pengingat diantrekan.`)
}
async function close() {
  if (!(await ask({ title: 'Tutup konfirmasi?', message: 'Wali tidak bisa lagi menjawab atau mengubah jawaban. Bisa dibuka lagi.', confirmText: 'Tutup' }))) return
  await run(() => api.post(`${base()}/susulan/close`), 'Konfirmasi ditutup')
}
async function enroll() {
  const to = props.data.otherMunaqosyah.find((o) => o.id === target.value)
  const ok = await ask({ title: 'Ikutkan yang sudah tanda tangan?', message: `${agreed.value.map((r) => r.name).join(', ')} ditambahkan sebagai peserta "${to?.title}".`, confirmText: 'Ikutkan' })
  if (!ok) return
  await run(() => api.post(`${base()}/retake`, { targetActivityId: target.value }), (d) => `${d.added.length} santri diikutkan ke ${to?.title}.`)
}
</script>

<style scoped>
.mqx { display: grid; gap: 10px; }
.mqx p { margin: 0; font-size: 0.9rem; }
.mqx-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mqx-note { padding: 8px 12px; border-radius: 12px; background: #fff; white-space: pre-line; }
.mqx-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
.mqx-tiles div { display: grid; justify-items: center; padding: 8px 2px; border-radius: 12px; background: #fff; }
.mqx-tiles strong { font-size: 1.35rem; font-variant-numeric: tabular-nums; }
.mqx-tiles span { color: var(--muted); font-size: 0.72rem; text-align: center; }
.mqx-tiles .is-ttd strong { color: var(--emerald); }
.mqx-tiles .is-setuju strong,
.mqx-tiles .is-tanya strong { color: var(--gold); }
.mqx-letter { text-decoration: none; display: inline-flex; align-items: center; }
.mqx-letters { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 0.86rem; }
.mqx-letters a { display: inline-flex; align-items: center; min-height: 36px; color: var(--emerald); font-weight: 700; }
.mqx-points { min-height: 150px; line-height: 1.5; resize: vertical; }
.mqx-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.mqx-list li { display: grid; gap: 4px; padding: 10px 12px; border-radius: 14px; background: #fff; }
.mqx-list small { color: var(--muted); font-size: 0.78rem; white-space: pre-line; overflow-wrap: anywhere; }
.mqx-row { display: flex; align-items: center; gap: 8px; }
.mqx-row strong { flex: 1; min-width: 0; font-size: 0.92rem; overflow-wrap: anywhere; }
.mqx-quote { color: #7c3a0d; font-style: italic; white-space: pre-line; overflow-wrap: anywhere; }
.mqx-reply { display: grid; gap: 2px; padding: 8px 12px; border-left: 3px solid var(--emerald, #0a5c40); border-radius: 0 10px 10px 0; background: #eef7f2; }
.mqx-reply small { color: #0a5c40; font-weight: 700; }
.mqx-reply span { white-space: pre-line; overflow-wrap: anywhere; }
.mqx-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.mqx-actions .kg-btn { min-height: 40px; }
.mqx-buttons { display: grid; gap: 6px; justify-items: stretch; }
.mqx-buttons .kg-btn { min-height: 44px; }
.mqx-buttons .mq-link { justify-self: center; }
.mqx-enroll { display: grid; gap: 8px; padding-top: 10px; border-top: 1px dashed var(--line); }
.mqx-advice { display: grid; gap: 6px; margin: 8px 0; padding: 10px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 12px; background: #fff; }
.mqx-long { min-height: 96px; max-height: 260px; padding-block: 10px; line-height: 1.5; resize: vertical; field-sizing: content; }
.mqx-count { justify-self: end; margin-top: -2px; color: var(--muted); font-size: 0.72rem; font-variant-numeric: tabular-nums; }
.mqx-choice { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 12px; margin-bottom: 6px; border: 1px solid rgba(11, 59, 42, 0.15); border-radius: 12px; background: #fff; font-weight: 600; }
.mqx-choice input { width: 18px; height: 18px; accent-color: #0a5c40; }
</style>
