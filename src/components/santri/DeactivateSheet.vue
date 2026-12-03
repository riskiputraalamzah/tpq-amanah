<template>
  <!-- Nonaktifkan santri (backend santri_status_service.js): a guru for the jilid they teach, the admin for all.
       What hangs on the child is shown first; nothing is deleted. -->
  <Teleport to="body">
    <div class="ds-overlay" @click.self="close" @keydown.esc="close">
      <form class="ds" role="dialog" aria-modal="true" aria-labelledby="ds-title" @submit.prevent="submit">
        <header class="ds-head">
          <div>
            <h2 id="ds-title">Nonaktifkan santri</h2>
            <p>{{ santri.name }}</p>
          </div>
          <button type="button" class="ds-x" aria-label="Tutup" :disabled="busy" @click="close">✕</button>
        </header>

        <p v-if="!info && !error" class="ds-note">Memeriksa data santri…</p>
        <ul v-else-if="info && impact.length" class="ds-impact" aria-label="Yang perlu diketahui">
          <li v-for="x in impact" :key="x">{{ x }}</li>
        </ul>

        <template v-if="info">
          <fieldset class="ds-set">
            <legend>Alasan</legend>
            <label v-for="r in info.reasons" :key="r.value" class="ds-opt" :class="{ 'is-on': reason === r.value }">
              <input v-model="reason" type="radio" name="ds-reason" :value="r.value" /> {{ r.label }}
            </label>
          </fieldset>
          <label class="ds-label" for="ds-note">Catatan{{ reason === 'lainnya' ? '' : ' (opsional)' }}</label>
          <textarea id="ds-note" v-model="note" class="ds-input" rows="2" maxlength="300" placeholder="Contoh: ikut orang tua pindah kota"></textarea>
          <label class="ds-label" for="ds-last">Terakhir masuk</label>
          <input id="ds-last" v-model="lastDate" class="ds-input" type="date" :max="today" />
          <label v-if="info.guardians && reason !== 'ganda'" class="ds-check">
            <input v-model="tellWali" type="checkbox" /> Kabari wali lewat WA bot TPQ
          </label>
          <p class="ds-note">
            Langsung berlaku. Absen, nilai, dan tabungan tetap tersimpan. Kabar otomatis ke wali berhenti, portal wali hanya bisa dilihat.
            {{ admin ? '' : 'Admin dikabari. Bisa diaktifkan lagi dalam 7 hari.' }}
          </p>
        </template>
        <p v-if="error" class="ds-error" role="alert">{{ error }}</p>
        <button type="submit" class="ds-save" :disabled="busy || !ready">{{ busy ? 'Memproses…' : 'Nonaktifkan' }}</button>
      </form>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/services/api'
import { useToast } from '@/composables/useToast'

const props = defineProps({
  santri: { type: Object, required: true }, // { id, name }
  admin: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'done'])
const toast = useToast()
const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
const info = ref(null)
const reason = ref('')
const note = ref('')
const lastDate = ref('')
const tellWali = ref(false)
const busy = ref(false)
const error = ref('')
const ready = computed(() => !!info.value && !!reason.value && (reason.value !== 'lainnya' || note.value.trim().length >= 3))
const rupiah = (n) => `Rp${Number(n || 0).toLocaleString('id-ID')}`
const impact = computed(() => {
  const i = info.value
  return [
    i.savings > 0 && `Masih ada tabungan ${rupiah(i.savings)}. Uangnya tetap tercatat, selesaikan dengan wali.`,
    i.activities.length && `Terdaftar di kegiatan: ${i.activities.join(', ')}.`,
    i.izin && `Ada ${i.izin} izin yang belum lewat.`,
  ].filter(Boolean)
})
const close = () => {
  if (!busy.value) emit('close')
}
async function submit() {
  if (!ready.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await api.post(`/santri/${props.santri.id}/deactivate`, { reason: reason.value, note: note.value, lastDate: lastDate.value, tellWali: tellWali.value && reason.value !== 'ganda' })
    toast.success(`${data.name} dinonaktifkan${data.told ? ', wali dikabari lewat WA' : ''}.`)
    emit('done', data)
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum berhasil. Coba lagi.'
  } finally {
    busy.value = false
  }
}
onMounted(async () => {
  try {
    const { data } = await api.get(`/santri/${props.santri.id}/deactivate-preview`, { cache: false })
    info.value = data
    lastDate.value = data.lastDate || ''
  } catch (err) {
    error.value = err.response?.data?.error || 'Data santri belum bisa diperiksa. Tutup lalu coba lagi.'
  }
})
</script>

<style scoped>
.ds-overlay { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: flex-end; justify-content: center; background: rgba(3, 41, 29, 0.55); }
.ds { display: grid; gap: 8px; width: 100%; max-width: 480px; max-height: 92dvh; overflow-y: auto; padding: 18px 16px calc(18px + env(safe-area-inset-bottom)); border-radius: 22px 22px 0 0; background: #fbf9f3; color: #0b3b2a; text-align: left; }
.ds-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.ds-head h2 { margin: 0; font-size: 1.15rem; font-weight: 700; }
.ds-head p { margin: 2px 0 0; color: #475a50; font-weight: 700; }
.ds-x { flex: none; width: 44px; height: 44px; border: 1px solid rgba(11, 59, 42, 0.15); border-radius: 12px; background: #fff; color: #0b3b2a; font-size: 1.05rem; cursor: pointer; }
.ds-impact { display: grid; gap: 6px; margin: 4px 0; padding: 10px 12px 10px 28px; border: 1px solid #f4c95d; border-radius: 12px; background: #fffaeb; color: #7c3a0d; font-size: 0.88rem; line-height: 1.45; }
.ds-set { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 4px 0 0; padding: 0; border: 0; min-width: 0; }
.ds-set legend, .ds-label { padding: 0; margin: 4px 0 4px; font-size: 0.88rem; font-weight: 700; }
.ds-opt { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 8px 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 12px; background: #fff; font-weight: 700; cursor: pointer; }
.ds-opt.is-on { border-color: #0a5c40; background: #e3f1ea; }
.ds-opt input, .ds-check input { flex: none; width: 18px; height: 18px; accent-color: #0a5c40; }
.ds-input { width: 100%; min-height: 48px; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; background: #fff; font: inherit; font-size: 1rem; }
.ds-check { display: flex; align-items: center; gap: 10px; min-height: 48px; cursor: pointer; }
.ds-note { margin: 2px 0; color: #475a50; font-size: 0.86rem; line-height: 1.5; }
.ds-error { margin: 0; color: #8e1b12; font-size: 0.88rem; }
.ds-save { min-height: 52px; margin-top: 4px; border: 0; border-radius: 14px; background: #9b1c1c; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer; }
.ds-save:disabled { opacity: 0.5; cursor: default; }
@media (min-width: 640px) {
  .ds-overlay { align-items: center; padding: 20px; }
  .ds { border-radius: 22px; }
}
</style>
