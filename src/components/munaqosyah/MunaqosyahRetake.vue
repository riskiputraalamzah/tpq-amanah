<template>
  <!-- The wali's answer about the retake, on the private result page -->
  <section id="susulan" class="mqr" aria-labelledby="mqr-title">
    <h2 id="mqr-title">Ujian susulan</h2>
    <p v-if="retake.note" class="mqr-note">{{ retake.note }}</p>
    <p v-if="retake.advice" class="mqr-advice">
      <small>Saran ustadz/ustadzah</small>
      <strong v-if="retake.advice.label">{{ retake.advice.label }}</strong>
      <span v-if="retake.advice.note">{{ retake.advice.note }}</span>
    </p>

    <p v-if="retake.enrolled" class="mqr-done" role="status">Alhamdulillah, ananda sudah didaftarkan di <strong>{{ retake.enrolled }}</strong>.</p>

    <template v-else-if="retake.signed">
      <div class="mqr-done" role="status">
        <small>Surat pernyataan sudah ditandatangani</small>
        <strong>Ananda ikut susulan</strong>
        <span>Oleh {{ retake.signed.by }}</span>
      </div>
      <router-link :to="portal" class="mqr-link">Lihat surat atau ubah lewat portal wali</router-link>
    </template>

    <template v-else-if="retake.answer && !editing">
      <div class="mqr-done" role="status">
        <small>Jawaban Bapak/Ibu sudah diterima</small>
        <strong>{{ retake.answer.label }}</strong>
        <span v-if="retake.answer.note">“{{ retake.answer.note }}”</span>
      </div>
      <p v-if="retake.reply" class="mqr-advice mqr-reply">
        <small>Jawaban {{ retake.reply.by || 'ustadz/ustadzah' }}</small>
        <span>{{ retake.reply.text }}</span>
      </p>
      <router-link v-if="retake.open && retake.answer.value === 'ikut'" :to="portal" class="mqr-btn">Tanda tangani surat pernyataan</router-link>
      <button v-if="retake.open" type="button" class="mqr-link" @click="edit">Ubah jawaban</button>
      <p v-else class="mqr-muted">Konfirmasi sudah ditutup. Hubungi ustadz/ustadzah bila ingin mengubah.</p>
    </template>

    <form v-else-if="retake.open" class="mqr-form" @submit.prevent="send">
      <p v-if="retake.reply" class="mqr-advice mqr-reply">
        <small>Jawaban {{ retake.reply.by || 'ustadz/ustadzah' }}</small>
        <span>{{ retake.reply.text }}</span>
      </p>
      <fieldset>
        <legend>Apakah ananda akan ikut ujian susulan?</legend>
        <label v-for="o in retake.options" :key="o.value" class="mqr-choice" :class="{ 'is-on': value === o.value }">
          <input v-model="value" type="radio" name="mqr-value" :value="o.value" />
          <span>{{ o.label }}</span>
        </label>
      </fieldset>
      <template v-if="value === 'ikut'">
        <p class="mqr-sign">Persetujuan ikut disahkan dengan <strong>tanda tangan</strong> di surat pernyataan. Lanjutkan di portal wali (masuk dengan nomor WhatsApp Bapak/Ibu).</p>
        <router-link :to="portal" class="mqr-btn">Lanjut: baca & tanda tangani</router-link>
      </template>
      <template v-else-if="value">
        <label for="mqr-text">{{ value === 'tanya' ? 'Pertanyaan Bapak/Ibu' : 'Pesan untuk ustadz/ustadzah (boleh dikosongkan)' }}</label>
        <textarea id="mqr-text" v-model="note" rows="3" maxlength="600" :required="value === 'tanya'"></textarea>
      </template>
      <button v-if="value !== 'ikut'" type="submit" class="mqr-btn" :disabled="sending || !value || (value === 'tanya' && note.trim().length < 3)">{{ sending ? 'Mengirim…' : 'Kirim jawaban' }}</button>
      <p v-if="error" class="mqr-error" role="alert">{{ error }}</p>
    </form>

    <p v-else class="mqr-muted">Konfirmasi sudah ditutup. Hubungi ustadz/ustadzah bila ingin menyampaikan jawaban.</p>
  </section>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import api from '@/services/api'

const props = defineProps({
  token: { type: String, required: true },
  retake: { type: Object, required: true },
})
const emit = defineEmits(['saved'])

const portal = computed(() => `/wali/santri/${props.retake.santriId}/susulan/${props.retake.activityId}`)
const editing = ref(false)
const value = ref(props.retake.answer?.value || '')
const note = ref(props.retake.answer?.note || '')
const sending = ref(false)
const error = ref('')

// a note belongs to the answer it was written with: an old question must not travel along with "ikut"
watch(value, (v) => {
  const saved = props.retake.answer
  if (!saved?.note) return
  if (v !== saved.value && note.value === saved.note) note.value = ''
  else if (v === saved.value && !note.value) note.value = saved.note
})

function edit() {
  value.value = props.retake.answer?.value || ''
  note.value = props.retake.answer?.note || ''
  editing.value = true
}

async function send() {
  sending.value = true
  error.value = ''
  try {
    const { data } = await api.post(`/munaqosyah/public/s/${props.token}/susulan`, { value: value.value, note: note.value })
    editing.value = false
    emit('saved', data.retake)
  } catch (err) {
    error.value = err.response?.data?.error || 'Jawaban belum terkirim. Coba lagi.'
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
.mqr { display: grid; gap: 12px; padding: 18px 16px; border: 2px solid #f4c95d; border-radius: 22px; background: #fffaeb; color: #0b3b2a; scroll-margin-top: 72px; }
.mqr h2 { margin: 0; font-size: 1.2rem; font-weight: 700; text-align: center; }
.mqr p { margin: 0; line-height: 1.55; }
.mqr-note { text-align: center; white-space: pre-line; color: #475a50; }
.mqr-advice,
.mqr-done { display: grid; gap: 2px; padding: 12px 14px; border-radius: 14px; background: #e3f1ea; color: #0a5c40; }
.mqr-advice small,
.mqr-done small { font-size: 0.76rem; font-weight: 700; }
.mqr-done strong { font-size: 1.05rem; }
.mqr-advice span,
.mqr-done span { white-space: pre-line; overflow-wrap: anywhere; }
.mqr-reply { border-left: 4px solid #0a5c40; }
.mqr-form { display: grid; gap: 10px; }
.mqr-form fieldset { display: grid; gap: 8px; margin: 0; padding: 0; border: 0; }
.mqr-form legend { margin-bottom: 8px; padding: 0; font-weight: 700; }
.mqr-choice { display: flex; align-items: center; gap: 12px; min-height: 54px; padding: 8px 14px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 14px; background: #fff; font-weight: 700; cursor: pointer; }
.mqr-choice.is-on { border-color: #0a5c40; background: #e3f1ea; }
.mqr-choice input { width: 20px; height: 20px; flex: none; accent-color: #0a5c40; }
.mqr-form > label { font-size: 0.86rem; font-weight: 700; }
.mqr-form textarea { width: 100%; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; background: #fff; font: inherit; font-size: 1rem; resize: vertical; }
.mqr-btn { min-height: 52px; border: 0; border-radius: 14px; background: #0a5c40; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer; }
.mqr-btn:disabled { opacity: 0.5; cursor: default; }
a.mqr-btn { display: flex; align-items: center; justify-content: center; text-align: center; text-decoration: none; }
a.mqr-link { display: flex; align-items: center; justify-content: center; text-align: center; }
.mqr-sign { text-align: center; }
.mqr-link { min-height: 44px; border: 0; background: none; color: #0a5c40; font-weight: 700; text-decoration: underline; cursor: pointer; }
.mqr-muted { color: #5b6b62; font-size: 0.86rem; text-align: center; }
.mqr-error { color: #8e1b12; font-size: 0.86rem; }
</style>
