<template>
  <!-- Letting a wali go, or emptying a form the wrong family filled in (backend services/wali_link_guard.js).
       mode unlink: from a linked wali · dispute: the wali said "bukan anak saya" · clear: the form only -->
  <Teleport to="body">
    <div class="uw-overlay" @click.self="close" @keydown.esc="close">
      <form class="uw" role="dialog" aria-modal="true" aria-labelledby="uw-title" @submit.prevent="submit">
        <header class="uw-head">
          <div>
            <h2 id="uw-title">{{ title }}</h2>
            <p>{{ santri.name }}<template v-if="guardian"> · {{ relationLabel(guardian.relation) }} {{ displayPhone(guardian.phone) }}</template></p>
          </div>
          <button type="button" class="uw-x" aria-label="Tutup" :disabled="busy" @click="close">✕</button>
        </header>

        <fieldset v-if="mode === 'unlink'" class="uw-set">
          <legend>Kenapa dilepas?</legend>
          <label v-for="o in REASONS" :key="o.value" class="uw-opt" :class="{ 'is-on': reason === o.value }">
            <input v-model="reason" type="radio" name="uw-reason" :value="o.value" />
            <span><strong>{{ o.label }}</strong><small>{{ o.hint }}</small></span>
          </label>
        </fieldset>

        <fieldset v-if="asksForm" class="uw-set">
          <legend>Isi formulir data ananda{{ formName ? ` (atas nama ${formName})` : '' }}</legend>
          <label v-for="o in formOptions" :key="o.value" class="uw-opt" :class="{ 'is-on': form === o.value }">
            <input v-model="form" type="radio" name="uw-form" :value="o.value" />
            <span><strong>{{ o.label }}</strong><small>{{ o.hint }}</small></span>
          </label>
          <template v-if="form === 'move'">
            <label class="uw-label" for="uw-move">Santri yang benar (formulirnya masih kosong)</label>
            <select id="uw-move" v-model="moveTo" class="uw-input">
              <option value="">Pilih santri…</option>
              <option v-for="c in sortedCandidates" :key="c.santriId" :value="c.santriId">{{ c.name }} · {{ levelName(c.classId) }}</option>
            </select>
          </template>
          <p v-if="form !== 'keep' && others" class="uw-note is-warn">Masih ada wali lain yang tertaut dengan {{ santri.name }}. Pastikan formulir ini bukan isian wali tersebut.</p>
        </fieldset>
        <p v-else-if="hasForm && wrongPerson && !canDecide" class="uw-note is-warn">
          Formulirnya masih berisi data keluarga lain. Minta admin mengosongkannya sebelum wali yang benar ditautkan.
        </p>

        <p class="uw-note">{{ summary }}</p>
        <p v-if="error" class="uw-error" role="alert">{{ error }}</p>
        <button type="submit" class="uw-save" :disabled="busy || !ready">{{ busy ? 'Memproses…' : action }}</button>
      </form>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import api from '@/services/api'
import { useToast } from '@/composables/useToast'
import { RELATIONS, displayPhone } from '@/utils/santriProfile'
import { sameName } from '@/utils/nameMatch'

const props = defineProps({
  mode: { type: String, default: 'unlink' },
  santri: { type: Object, required: true }, // { santriId, name }
  guardian: { type: Object, default: null }, // { waliId, phone, relation }
  hasForm: { type: Boolean, default: false },
  formName: { type: String, default: '' },
  // the form was last filled in by this wali (unknown: true)
  filledByThis: { type: Boolean, default: true },
  others: { type: Boolean, default: false }, // another wali stays linked
  canDecide: { type: Boolean, default: false },
  candidates: { type: Array, default: () => [] }, // santri whose form is empty: { santriId, name, classId }
})
const emit = defineEmits(['close', 'done'])
const toast = useToast()
// not while the request runs
const close = () => {
  if (!busy.value) emit('close')
}

const REASONS = [
  { value: 'wrong', label: 'Salah orang', hint: 'Nomor ini bukan wali ananda' },
  { value: 'number', label: 'Ganti nomor', hint: 'Walinya benar, hanya nomornya berubah. Data tetap tersimpan' },
  { value: 'other', label: 'Alasan lain', hint: 'Data tetap tersimpan' },
]
const reason = ref('')
const form = ref(props.mode === 'clear' ? 'clear' : 'keep')
const moveTo = ref('')
const busy = ref(false)
const error = ref('')

const relationLabel = (r) => RELATIONS.find((x) => x.value === r)?.label || 'Wali'
const levelName = (id) => (String(id) === '7' ? 'Marhalah' : id ? `Jilid ${id}` : 'Tanpa jilid')
const wrongPerson = computed(() => props.mode !== 'unlink' || reason.value === 'wrong')
const asksForm = computed(() => props.hasForm && props.canDecide && wrongPerson.value)
const formOptions = computed(() => [
  { value: 'clear', label: 'Kosongkan', hint: 'Wali yang benar mengisi dari awal. Foto KK dihapus, isian lain bisa dikembalikan 30 hari' },
  ...(props.candidates.length ? [{ value: 'move', label: 'Pindahkan ke santri lain', hint: 'Isian dan foto KK ikut, lalu diverifikasi ulang' }] : []),
  ...(props.mode === 'clear' ? [] : [{ value: 'keep', label: 'Biarkan', hint: 'Isiannya memang data ananda ini' }]),
])
// the name on the form first: usually the child it belongs to
const sortedCandidates = computed(() => {
  const near = (c) => (props.formName && sameName(c.name, props.formName) ? 0 : 1)
  return [...props.candidates].filter((c) => c.santriId !== props.santri.santriId).sort((a, b) => near(a) - near(b) || a.name.localeCompare(b.name, 'id'))
})
watch(reason, () => {
  if (props.mode !== 'unlink') return
  form.value = reason.value === 'wrong' && props.hasForm && props.canDecide && (props.filledByThis || !props.others) ? 'clear' : 'keep'
})
if (props.mode === 'dispute' && props.hasForm && props.canDecide && (props.filledByThis || !props.others)) form.value = 'clear'
watch(form, (v) => {
  if (v !== 'move') return
  const first = sortedCandidates.value[0]
  if (!moveTo.value && first && props.formName && sameName(first.name, props.formName)) moveTo.value = first.santriId
})

const title = computed(() => ({ unlink: 'Lepas tautan wali', dispute: 'Lepas: bukan anaknya', clear: 'Formulir salah orang' })[props.mode])
const action = computed(() => (props.mode === 'clear' ? (form.value === 'move' ? 'Pindahkan formulir' : 'Kosongkan formulir') : 'Lepas tautan'))
const ready = computed(() => (props.mode !== 'unlink' || !!reason.value) && (form.value !== 'move' || !!moveTo.value))
const summary = computed(() =>
  props.mode === 'clear'
    ? 'Nama dan absensi santri tidak berubah. Yang dikosongkan hanya formulir data ananda.'
    : 'Nomor ini dikabari lewat WA bot TPQ bahwa tautannya dilepas, dan tidak menerima kabar ananda lagi.',
)

async function submit() {
  if (!ready.value || busy.value) return
  busy.value = true
  error.value = ''
  const body = { form: asksForm.value ? form.value : 'keep', moveTo: form.value === 'move' ? moveTo.value : '' }
  const id = props.santri.santriId
  try {
    let data
    if (props.mode === 'clear') data = { cleared: (await api.post(`/wali/admin/santri/${id}/profile/clear`, { moveTo: body.moveTo })).data }
    else if (props.mode === 'dispute') data = (await api.post(`/wali/admin/disputes/${id}/${props.guardian.waliId}/decide`, { action: 'release', ...body })).data
    else data = (await api.post(`/wali/admin/guardians/${id}/${props.guardian.waliId}/unlink`, body)).data
    const moved = data.cleared?.movedTo?.name
    const formText = moved ? `Formulir dipindah ke ${moved}.` : data.cleared ? 'Formulir dikosongkan.' : ''
    toast.success([props.mode === 'clear' ? '' : 'Tautan wali dilepas, wali dikabari lewat WA.', formText].filter(Boolean).join(' '))
    emit('done', data)
    emit('close')
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum berhasil. Coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.uw-overlay { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: flex-end; justify-content: center; background: rgba(3, 41, 29, 0.55); }
.uw { display: grid; gap: 10px; width: 100%; max-width: 480px; max-height: 92dvh; overflow-y: auto; padding: 18px 16px calc(18px + env(safe-area-inset-bottom)); border-radius: 22px 22px 0 0; background: #fbf9f3; color: #0b3b2a; text-align: left; }
.uw-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.uw-head h2 { margin: 0; font-size: 1.15rem; font-weight: 700; }
.uw-head p { margin: 2px 0 0; color: #475a50; font-weight: 700; }
.uw-x { flex: none; width: 44px; height: 44px; border: 1px solid rgba(11, 59, 42, 0.15); border-radius: 12px; background: #fff; color: #0b3b2a; font-size: 1.05rem; cursor: pointer; }
.uw-set { display: grid; gap: 8px; margin: 0; padding: 0; border: 0; min-width: 0; }
.uw-set legend, .uw-label { padding: 0; margin: 4px 0 6px; font-size: 0.88rem; font-weight: 700; }
.uw-opt { display: flex; align-items: flex-start; gap: 10px; min-height: 48px; padding: 10px 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 12px; background: #fff; cursor: pointer; }
.uw-opt.is-on { border-color: #0a5c40; background: #e3f1ea; }
.uw-opt input { flex: none; width: 18px; height: 18px; margin-top: 2px; accent-color: #0a5c40; }
.uw-opt strong { display: block; font-size: 0.95rem; }
.uw-opt small { display: block; margin-top: 2px; color: #475a50; font-size: 0.82rem; line-height: 1.4; }
.uw-input { width: 100%; min-height: 48px; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; background: #fff; font-size: 1rem; }
.uw-note { margin: 0; color: #475a50; font-size: 0.86rem; line-height: 1.5; }
.uw-note.is-warn { padding: 10px 12px; border: 1px solid #f4c95d; border-radius: 12px; background: #fffaeb; color: #7c3a0d; }
.uw-error { margin: 0; color: #8e1b12; font-size: 0.88rem; }
.uw-save { min-height: 52px; border: 0; border-radius: 14px; background: #9b1c1c; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer; }
.uw-save:disabled { opacity: 0.5; cursor: default; }
@media (min-width: 640px) {
  .uw-overlay { align-items: center; padding: 20px; }
  .uw { border-radius: 22px; }
}
</style>
