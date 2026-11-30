<template>
  <div data-draft-page="off" class="kg mq mqn">
    <router-link :to="backTo" class="kg-back">← {{ d?.activity.title || 'Munaqosyah' }}</router-link>

    <PageSkeleton v-if="loading && !d" :rows="5" label="Memuat penilaian" />
    <p v-else-if="loadError" class="kg-note is-danger" role="alert">{{ loadError }}</p>

    <template v-else-if="d">
      <header class="mqn-head">
        <span class="mq-no mq-no-lg" :aria-label="`Nomor peserta ${d.santri.pesertaNo ?? 'belum ada'}`">{{ d.santri.pesertaNo ?? '–' }}</span>
        <div class="mqn-who">
          <h1>{{ d.santri.name }}</h1>
          <p>{{ levelName(d.santri.classId) }} · peserta {{ d.position }} dari {{ d.total }}</p>
        </div>
        <div class="mqn-step">
          <button type="button" class="kg-btn kg-btn-sm" :disabled="!d.prevId" aria-label="Santri sebelumnya" @click="goSantri(d.prevId)">‹</button>
          <button type="button" class="kg-btn kg-btn-sm" :disabled="!d.nextId" aria-label="Santri berikutnya" @click="goSantri(d.nextId)">›</button>
        </div>
      </header>

      <p v-if="!editable" class="kg-note is-warn" role="status">
        {{ d.activity.status === 'closed' ? 'Kegiatan sudah ditutup, nilai hanya bisa dilihat.' : d.scoring.reason }}
      </p>

      <p v-if="editable && d.munaq.resultsPublishedAt" class="kg-note is-warn" role="status">Hasil sudah diumumkan: perubahan nilai langsung terlihat wali.</p>

      <!-- the result so far, always in view -->
      <div class="mqn-summary">
        <div class="mqn-sum-main">
          <span>{{ decider.label }}</span>
          <strong>{{ live.values[decider.id] ?? '–' }}<small>/{{ decider.max }}</small></strong>
          <span v-if="live.passed != null" class="kg-pill" :class="live.passed ? 'is-ok' : 'is-warn'">{{ RESULT_LABEL[live.passed] }}</span>
          <span v-else class="mqn-sum-wait">Lulus bila ≥ {{ live.passMin }}</span>
        </div>
        <span class="mqn-save" :class="`is-${saveState}`" role="status" aria-live="polite">{{ SAVE_TEXT[saveState] }}</span>
      </div>

      <div class="mqn-tabs" role="tablist" aria-label="Formulir penilaian">
        <button
          v-for="f in d.template.forms"
          :key="f.id"
          type="button"
          role="tab"
          class="mqn-tab"
          :aria-selected="formId === f.id"
          @click="formId = f.id"
        >
          <span class="mqn-tab-check" :class="{ 'is-done': entries[f.id]?.done }" aria-hidden="true">{{ entries[f.id]?.done ? '✓' : '' }}</span>
          {{ f.label }}
          <small v-if="live.values[f.id] != null">{{ live.values[f.id] }}</small>
        </button>
      </div>

      <section v-if="form" class="mqn-form" :aria-label="form.label">
        <div class="mqn-form-head">
          <h2>{{ form.label }}</h2>
          <p>{{ form.code }} · nilai maks {{ form.max }}<template v-if="form.decides"> · <strong>penentu kelulusan</strong></template></p>
        </div>

        <article v-for="part in form.parts" :key="part.id" class="mqn-part">
          <header class="mqn-part-head">
            <strong>{{ part.label }}</strong>
            <span class="mqn-part-val">{{ partValue(part, entry.parts[part.id]) }}<small>/{{ part.max }}</small></span>
          </header>
          <p v-if="part.items.length && part.mode !== 'items'" class="mqn-items">{{ part.items.join(' · ') }}</p>

          <template v-if="part.mode === 'jk'">
            <Counter label="Salah Jali" weight="×3" :value="entry.parts[part.id].j" :disabled="!editable" @change="(v) => setCount(part, 'j', v)" />
            <Counter label="Salah Khofi" weight="×1" :value="entry.parts[part.id].k" :disabled="!editable" @change="(v) => setCount(part, 'k', v)" />
          </template>
          <Counter v-else-if="part.mode === 'k'" label="Salah" weight="×1" :value="entry.parts[part.id].k" :disabled="!editable" @change="(v) => setCount(part, 'k', v)" />
          <template v-else>
            <Counter
              v-for="(item, i) in part.items"
              :key="i"
              :label="item"
              :value="entry.parts[part.id].items[i] || 0"
              :disabled="!editable"
              @change="(v) => setItem(part, i, v)"
            />
          </template>

          <label class="mqn-note">
            <span>Ket / catatan munaqis (opsional)</span>
            <input :value="entry.notes[part.id] || ''" class="kg-input" maxlength="200" :disabled="!editable" placeholder="Contoh: panjang pendek" @input="setNote(part, $event.target.value)" />
          </label>
        </article>

        <label class="mqn-note">
          <span>Nama munaqis (opsional)</span>
          <input :value="entry.munaqis" class="kg-input" maxlength="60" :disabled="!editable" placeholder="Contoh: Ustadzah Aisyah" @input="setMunaqis($event.target.value)" />
        </label>

        <div v-if="editable" class="mqn-form-actions">
          <button v-if="!entry.done" type="button" class="kg-btn kg-btn-primary" @click="markDone">✓ Tandai sudah dinilai (tanpa salah)</button>
          <template v-else>
            <button v-if="nextForm" type="button" class="kg-btn kg-btn-primary" @click="openForm(nextForm.id)">Lanjut: {{ nextForm.label }} ›</button>
            <button v-else-if="d.nextId" type="button" class="kg-btn kg-btn-primary" @click="goSantri(d.nextId)">Santri berikutnya ›</button>
            <button type="button" class="mq-link" @click="clearForm">Kosongkan formulir ini</button>
          </template>
        </div>
      </section>

      <p v-if="d.scoredByName" class="mqn-by">Terakhir diisi {{ d.scoredByName }}</p>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, h } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import { useDialog } from '@/composables/useDialog'
import { computeResult, partValue, blankEntry, RESULT_LABEL } from '@/utils/munaqosyah'
import '@/views/dashboard/guru/kegiatan.css'
import '@/components/munaqosyah/munaqosyah.css'

// + / − counter, big enough for a thumb
const Counter = (props, { emit }) =>
  h('div', { class: 'mqn-counter' }, [
    h('span', { class: 'mqn-counter-label' }, [props.label, props.weight ? h('small', ` ${props.weight}`) : null]),
    h('button', { type: 'button', class: 'mqn-cbtn', disabled: props.disabled || !props.value, 'aria-label': `Kurangi ${props.label}`, onClick: () => emit('change', props.value - 1) }, '−'),
    h('output', { class: 'mqn-cval', 'aria-live': 'polite' }, String(props.value || 0)),
    h('button', { type: 'button', class: 'mqn-cbtn is-plus', disabled: props.disabled || props.value >= 99, 'aria-label': `Tambah ${props.label}`, onClick: () => emit('change', props.value + 1) }, '+'),
  ])
Counter.props = ['label', 'weight', 'value', 'disabled']
Counter.emits = ['change']

const SAVE_TEXT = { idle: '', pending: 'Menunggu…', saving: 'Menyimpan…', saved: 'Tersimpan ✓', error: 'Belum tersimpan, mencoba lagi…' }
const DELAY = 700

const route = useRoute()
const router = useRouter()
const { ask } = useDialog()

const loading = ref(true)
const loadError = ref('')
const d = ref(null)
const entries = reactive({})
const formId = ref('')
const saveState = ref('idle')
const pending = new Map() // formId -> timer
let chain = Promise.resolve()
let retryTimer = null

const activityId = computed(() => String(route.params.id))
const santriId = computed(() => String(route.params.santriId))
const backTo = computed(() => `/dashboard/munaqosyah/${activityId.value}`)
const editable = computed(() => !!d.value && d.value.scoring.open && d.value.activity.status === 'open')
const form = computed(() => d.value?.template.forms.find((f) => f.id === formId.value))
const entry = computed(() => entries[formId.value])
const live = computed(() => computeResult(d.value.template, entries))
const decider = computed(() => d.value.template.forms.find((f) => f.id === d.value.template.pass.formId))
const nextForm = computed(() => {
  const forms = d.value?.template.forms || []
  return forms.slice(forms.findIndex((f) => f.id === formId.value) + 1).find((f) => !entries[f.id]?.done) || null
})

function levelName(id) {
  if (!id) return ''
  return /^\d+$/.test(String(id)) ? `Jilid ${id}` : String(id).charAt(0).toUpperCase() + String(id).slice(1)
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await api.get(`/munaqosyah/${activityId.value}/sheet/${santriId.value}`, { cache: false })
    for (const k of Object.keys(entries)) delete entries[k]
    for (const f of data.template.forms) {
      const saved = data.entries?.[f.id]
      const blank = blankEntry(f)
      entries[f.id] = saved
        ? { ...blank, ...saved, parts: { ...blank.parts, ...saved.parts }, notes: { ...(saved.notes || {}) }, munaqis: saved.munaqis || '' }
        : blank
    }
    d.value = data
    // open the first form not filled yet
    formId.value = (data.template.forms.find((f) => !entries[f.id].done) || data.template.forms[0]).id
    saveState.value = 'idle'
  } catch (err) {
    loadError.value = err.response?.data?.error || 'Penilaian belum bisa dimuat.'
  } finally {
    loading.value = false
  }
}

function touch(fid = formId.value) {
  if (!editable.value) return
  entries[fid].done = true
  saveState.value = 'pending'
  clearTimeout(pending.get(fid))
  pending.set(fid, setTimeout(() => save(fid), DELAY))
}

function save(fid) {
  clearTimeout(pending.get(fid))
  pending.delete(fid)
  const body = entries[fid].done ? { formId: fid, entry: JSON.parse(JSON.stringify(entries[fid])) } : { formId: fid, clear: true }
  const aid = activityId.value
  const sid = santriId.value
  chain = chain.then(async () => {
    saveState.value = 'saving'
    try {
      await api.put(`/munaqosyah/${aid}/sheet/${sid}`, body)
      if (!pending.size) saveState.value = 'saved'
    } catch (err) {
      const status = err.response?.status
      if (status && status < 500 && status !== 408 && status !== 429) {
        // refused (locked, closed): stop and say why
        saveState.value = 'idle'
        loadError.value = ''
        await ask({ title: 'Nilai tidak tersimpan', message: err.response?.data?.error || 'Ditolak server.', confirmText: 'Muat ulang' })
        await load()
        return
      }
      saveState.value = 'error'
      clearTimeout(retryTimer)
      retryTimer = setTimeout(() => save(fid), 5000)
    }
  })
  return chain
}

async function flush() {
  for (const fid of [...pending.keys()]) save(fid)
  await chain
  return saveState.value !== 'error'
}

function setCount(part, key, v) {
  entry.value.parts[part.id][key] = Math.max(0, Math.min(99, v))
  touch()
}
function setItem(part, i, v) {
  const items = entry.value.parts[part.id].items
  if (v > 0) items[i] = Math.min(99, v)
  else delete items[i]
  touch()
}
function setNote(part, text) {
  entry.value.notes[part.id] = text
  touch()
}
function setMunaqis(text) {
  entry.value.munaqis = text
  touch()
}
function markDone() {
  touch()
}
async function clearForm() {
  if (!(await ask({ title: `Kosongkan ${form.value.label}?`, message: 'Semua hitungan salah dan catatan di formulir ini dihapus.', tone: 'danger', confirmText: 'Kosongkan' }))) return
  const fid = formId.value
  entries[fid] = blankEntry(form.value)
  clearTimeout(pending.get(fid))
  saveState.value = 'pending'
  save(fid)
}

async function goSantri(id) {
  if (id) router.push(`/dashboard/munaqosyah/${activityId.value}/nilai/${id}`)
}

async function leaveOk() {
  if (!pending.size && saveState.value !== 'error' && saveState.value !== 'saving') return true
  if (await flush()) return true
  return ask({ title: 'Nilai belum tersimpan', message: 'Koneksi bermasalah. Tetap pindah halaman? Perubahan terakhir bisa hilang.', tone: 'danger', confirmText: 'Tetap pindah' })
}

onBeforeRouteLeave(leaveOk)
onBeforeRouteUpdate(async () => {
  if (!(await leaveOk())) return false
  clearTimeout(retryTimer)
  return true
})
// next / previous santri reuse this page: load when the id changes
watch(santriId, (id, old) => {
  if (id && id !== old) load()
})

const beforeUnload = (e) => {
  if (pending.size || saveState.value === 'saving' || saveState.value === 'error') {
    e.preventDefault()
    e.returnValue = ''
  }
}
onMounted(() => {
  window.addEventListener('beforeunload', beforeUnload)
  load()
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', beforeUnload)
  clearTimeout(retryTimer)
})
// "Lanjut" sits under the form: bring the tabs back into view
function openForm(id) {
  formId.value = id
  requestAnimationFrame(() => document.querySelector('.mqn-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
</script>
