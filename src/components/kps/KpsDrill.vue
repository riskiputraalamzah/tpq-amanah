<template>
  <!-- Drill bersama: the jilid reads the same pages; one setting for everybody, then only who differs is changed.
       One save. Used in the KBM form, the KBM's test page and Absen Santri. -->
  <div class="dr" :data-unsaved="dirty ? '1' : null">
    <div class="dr-grid">
      <div class="dr-settings">
        <section class="dr-card">
          <h3><span>1</span> Yang dibaca</h3>
          <template v-if="base === 'jilid'">
            <label class="dr-field">
              Jilid
              <select v-model="jilid" class="dr-input" aria-label="Jilid yang di-drill" @change="placeFromLast">
                <option v-for="n in 6" :key="n" :value="String(n)">Jilid {{ n }}</option>
              </select>
            </label>
            <div class="dr-range">
              <div v-for="f in PAGE_FIELDS" :key="f.key" class="dr-field">
                <span :id="`dr-${f.key}`">{{ f.label }}</span>
                <div class="dr-stepper" role="group" :aria-labelledby="`dr-${f.key}`">
                  <button type="button" data-draft-edit :aria-label="`${f.label}: kurangi`" @click="step(f.key, -1)">−</button>
                  <input :value="f.key === 'page' ? page : pageTo" type="number" inputmode="numeric" min="1" :max="PAGES" :aria-label="f.label" @change="setPage(f.key, $event.target.value)" />
                  <button type="button" data-draft-edit :aria-label="`${f.label}: tambah`" @click="step(f.key, 1)">+</button>
                </div>
              </div>
            </div>
          </template>
          <template v-else>
            <label class="dr-field">
              Surat
              <select v-model.number="surah" class="dr-input" @change="surahChanged">
                <option v-for="(s, i) in SURAHS" :key="i" :value="i + 1">{{ i + 1 }}. {{ s[0] }} ({{ s[1] }} ayat)</option>
              </select>
            </label>
            <div class="dr-range">
              <label class="dr-field">Dari ayat<input v-model.number="ayatFrom" type="number" inputmode="numeric" class="dr-input" min="1" :max="maxAyat" /></label>
              <label class="dr-field">Sampai ayat<input v-model.number="ayatTo" type="number" inputmode="numeric" class="dr-input" :min="ayatFrom || 1" :max="maxAyat" /></label>
            </div>
          </template>
          <p class="dr-hint">{{ lastHint }}</p>
        </section>

        <section class="dr-card">
          <h3><span>2</span> Nilai untuk semua <em>(boleh kosong)</em></h3>
          <div class="dr-scores" role="group" aria-label="Nilai untuk semua santri">
            <button v-for="q in QUICK_SCORES" :key="q" type="button" :aria-pressed="common.score === q" @click="common.score = common.score === q ? null : q">{{ scoreText(q) }}</button>
            <input :value="otherText(common.score)" class="dr-other" inputmode="decimal" placeholder="lain" aria-label="Nilai lain untuk semua" @change="common.score = typed($event, common.score)" />
          </div>
          <div class="dr-chips" role="group" aria-label="Catatan untuk semua santri">
            <button v-for="c in NOTE_CHIPS" :key="c" type="button" :aria-pressed="hasChip(common.notes, c)" @click="common.notes = toggleChip(common.notes, c)">{{ c }}</button>
          </div>
          <input v-model="common.notes" class="dr-input" maxlength="300" aria-label="Catatan untuk semua" placeholder="Catatan lain (opsional)" />
        </section>
      </div>

      <section class="dr-card dr-people">
        <h3><span>3</span> Santri <em>({{ chosen.length }} ikut)</em></h3>
        <p class="dr-hint">Semua dianggap lancar dengan nilai di atas. Ubah hanya yang berbeda; hilangkan centang bila tidak ikut.</p>
        <label class="dr-advance" :class="{ 'is-on': advance }">
          <input v-model="advance" type="checkbox" />
          <span>
            <strong>Lanjut semua yang dicentang</strong>
            <small>Halaman tiap ananda ikut maju, sama seperti menekan "Lanjut" satu per satu. Yang "Perlu ulang" tidak dimajukan.</small>
          </span>
        </label>
        <ul>
          <li v-for="s in students" :key="s.id" class="dr-row" :class="{ 'is-open': rows[s.id]?.open, 'is-off': !rows[s.id]?.include }">
            <template v-if="rows[s.id]">
              <div class="dr-head">
                <label class="dr-who">
                  <input v-model="rows[s.id].include" type="checkbox" :aria-label="`${s.name} ikut drill`" />
                  <span>
                    <strong>{{ s.name }}</strong>
                    <small>{{ summary(s) }}</small>
                    <small v-if="advance && ownPlan(s)" class="dr-own" :class="{ 'is-skip': !ownPlan(s).ok }">{{ ownPlan(s).text }}</small>
                  </span>
                </label>
                <button v-if="rows[s.id].include" type="button" class="dr-edit" :aria-expanded="rows[s.id].open" :aria-label="`Ubah nilai ${s.name}`" @click="rows[s.id].open = !rows[s.id].open">
                  <span class="dr-edit-narrow">{{ rows[s.id].open ? 'Selesai' : 'Ubah' }}</span><span class="dr-edit-wide">{{ rows[s.id].open ? 'Tutup catatan' : 'Catatan' }}</span>
                </button>
              </div>
              <div v-if="rows[s.id].include" class="dr-quick">
                <div class="dr-scores" role="group" :aria-label="`Nilai ${s.name}`">
                  <button v-for="q in QUICK_SCORES" :key="q" type="button" :aria-pressed="scoreOf(s.id) === q" @click="pick(s.id, q)">{{ scoreText(q) }}</button>
                  <input :value="otherText(scoreOf(s.id))" class="dr-other" inputmode="decimal" placeholder="lain" :aria-label="`Nilai lain ${s.name}`" @change="setScore(s.id, typed($event, scoreOf(s.id)))" />
                </div>
                <button type="button" class="dr-repeat" :aria-pressed="rows[s.id].repeat" @click="rows[s.id].repeat = !rows[s.id].repeat">Perlu ulang</button>
              </div>
              <div v-if="rows[s.id].include && rows[s.id].open" class="dr-note">
                <div class="dr-chips" role="group" :aria-label="`Catatan ${s.name}`">
                  <button v-for="c in NOTE_CHIPS" :key="c" type="button" :aria-pressed="hasChip(notesOf(s.id), c)" @click="setNotes(s.id, toggleChip(notesOf(s.id), c))">{{ c }}</button>
                </div>
                <input :value="notesOf(s.id)" class="dr-input" maxlength="300" :aria-label="`Catatan khusus ${s.name}`" placeholder="Catatan khusus ananda" @input="setNotes(s.id, $event.target.value)" />
                <button v-if="isChanged(s.id)" type="button" class="dr-link" @click="follow(s.id)">Samakan dengan yang lain</button>
              </div>
            </template>
          </li>
        </ul>
      </section>
    </div>

    <div class="dr-foot">
      <p v-if="failed.length" class="dr-error" role="alert">
        Belum tersimpan:
        <span v-for="f in failed" :key="f.santriId">{{ f.error }}</span>
      </p>
      <p v-if="error" class="dr-error" role="alert">{{ error }}</p>
      <p v-if="problem" class="dr-error">{{ problem }}</p>
      <button type="button" class="dr-save" :disabled="busy || !!problem || !canSave" @click="save">
        {{ busy ? 'Menyimpan…' : saveLabel }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useToast } from '@/composables/useToast'
import { PAGES, NOTE_CHIPS, QUICK_SCORES, parseScore, scoreText, normalizeLevel, placeText, mainKind } from '@/utils/kps'
import { ownPlace } from '@/utils/kpsDrill'
import { SURAHS, ayatCount } from '@/utils/surahs'
import { drillStart, commonOf, toggleChip, hasChip } from '@/utils/kpsDrill'

const props = defineProps({
  students: { type: Array, required: true }, // those who came: [{ id, name, classId }]
  kps: { type: Object, required: true }, // useKpsDay(), loaded for this day and sesi
  level: { type: String, required: true }, // the jilid of this class ("7": Marhalah, the Qur'an)
  forceBase: { type: String, default: '' }, // optional override: 'jilid' | 'quran' (unlocks Al-Qur'an drill for Jilid 1-6!)
})
const emit = defineEmits(['saved'])
const toast = useToast()
const PAGE_FIELDS = [{ key: 'page', label: 'Dari halaman' }, { key: 'pageTo', label: 'Sampai halaman' }]

const levelId = computed(() => normalizeLevel(props.level))
const base = computed(() => (props.forceBase === 'quran' || props.forceBase === 'jilid' ? props.forceBase : levelId.value === '7' ? 'quran' : 'jilid'))
const jilid = ref('1')
const page = ref(1)
const pageTo = ref(1)
const surah = ref(1)
const ayatFrom = ref(1)
const ayatTo = ref(1)
const common = reactive({ score: null, notes: '' })
const rows = reactive({}) // id -> { include, score?, notes?, repeat, open }: score / notes only when different
const advance = ref(false) // also "Lanjut" on each ticked child's own page
const busy = ref(false)
const error = ref('')
const failed = ref([])
const baseline = ref(null) // what was loaded or saved: { head, rows: { id: row } }

const drillOf = (id) => props.kps.day.value?.tests?.[id]?.drill || null
const maxAyat = computed(() => ayatCount(surah.value) || 1)

function setPlace(p) {
  if (!p) return
  if (base.value === 'quran') {
    surah.value = Number(p.surah)
    ayatFrom.value = Number(p.ayatFrom)
    ayatTo.value = Number(p.ayatTo || p.ayatFrom)
  } else {
    jilid.value = String(p.jilid)
    page.value = Number(p.page)
    pageTo.value = Number(p.pageTo || p.page)
  }
}
const lastDrill = computed(() => props.kps.day.value?.drills?.[base.value === 'quran' ? 'quran' : jilid.value] || null)
const lastHint = computed(() => {
  const d = lastDrill.value
  if (!d) return 'Belum ada drill sebelumnya.'
  return `Drill terakhir: ${placeText('drill', d.last).replace(/^Drill /, '')}.`
})
// another jilid chosen: the pages after its own last drill
function placeFromLast() {
  const d = props.kps.day.value?.drills?.[jilid.value]
  page.value = d?.next?.page || 1
  pageTo.value = d?.next?.pageTo || page.value
}
const clamp = (n) => Math.min(PAGES, Math.max(1, Math.round(Number(n) || 1)))
function setPage(key, value) {
  if (key === 'page') {
    page.value = clamp(value)
    if (pageTo.value < page.value) pageTo.value = page.value
  } else pageTo.value = Math.max(page.value, clamp(value))
}
const step = (key, by) => setPage(key, (key === 'page' ? page.value : pageTo.value) + by)
function surahChanged() {
  ayatFrom.value = 1
  ayatTo.value = Math.min(maxAyat.value, ayatTo.value || 1)
}

// Unsaved means the teacher changed something. A child joining or leaving the list (attendance changed) is not that.
const headNow = () => JSON.stringify([jilid.value, page.value, pageTo.value, surah.value, ayatFrom.value, ayatTo.value, common.score, common.notes])
const rowNow = (r) => JSON.stringify([r.include, r.score === undefined ? 'follow' : r.score, r.notes === undefined ? 'follow' : r.notes, r.repeat])
const markClean = () => (baseline.value = { head: headNow(), rows: Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, rowNow(r)])) })
const dirty = computed(() => {
  const b = baseline.value
  if (!b) return false
  return headNow() !== b.head || props.students.some((s) => rows[s.id] && rowNow(rows[s.id]) !== b.rows[s.id])
})

// from what this sesi already has, else from the jilid's last drill
function start() {
  const day = props.kps.day.value
  if (!day) return
  const saved = props.students.map((s) => drillOf(s.id)).filter((t) => t && t.base === base.value)
  jilid.value = /^[1-6]$/.test(levelId.value) ? levelId.value : '1'
  setPlace(saved[0] || drillStart(base.value, day.drills, jilid.value, props.students.map((s) => props.kps.positionOf(s.id, base.value))))
  common.score = commonOf(saved.map((t) => t.score ?? null), null)
  common.notes = commonOf(saved.map((t) => t.notes || ''), '')
  for (const id of Object.keys(rows)) delete rows[id]
  addMissing(saved.length > 0)
  failed.value = []
  error.value = ''
  markClean()
}
function addMissing(hasSaved) {
  for (const s of props.students) {
    if (rows[s.id]) continue
    const t = drillOf(s.id)
    const row = { include: t ? true : !hasSaved && normalizeLevel(s.classId) === levelId.value, repeat: t?.result === 'ulang', open: false }
    if (t && (t.score ?? null) !== common.score) row.score = t.score ?? null
    if (t && (t.notes || '') !== common.notes) row.notes = t.notes || ''
    rows[s.id] = row
    if (baseline.value) baseline.value = { ...baseline.value, rows: { ...baseline.value.rows, [s.id]: rowNow(row) } }
  }
}
watch(() => !!props.kps.day.value, (ok) => ok && !baseline.value && start(), { immediate: true })
watch(base, () => { if (props.kps.day.value) start() })
// someone marked present later joins without disturbing what is being filled in
watch(
  () => props.students.map((s) => s.id).join(','),
  () => {
    if (!baseline.value) return start()
    addMissing(props.students.some((s) => drillOf(s.id)))
  },
)

const scoreOf = (id) => (rows[id].score !== undefined ? rows[id].score : common.score)
function notesOf(id) {
  if (rows[id].notes !== undefined) return rows[id].notes
  // the common "Lancar" is not said of a child who has to repeat
  return rows[id].repeat && hasChip(common.notes, 'Lancar') ? toggleChip(common.notes, 'Lancar') : common.notes
}
function setScore(id, value) {
  if (value === common.score) delete rows[id].score
  else rows[id].score = value
}
const pick = (id, q) => setScore(id, scoreOf(id) === q ? null : q)
function setNotes(id, value) {
  if (value === common.notes) delete rows[id].notes
  else rows[id].notes = value
}
const isChanged = (id) => rows[id].score !== undefined || rows[id].notes !== undefined || rows[id].repeat
function follow(id) {
  delete rows[id].score
  delete rows[id].notes
  rows[id].repeat = false
}
// a score typed by hand ("8,2"); a wrong one keeps what was there
function typed(event, before) {
  const v = parseScore(event.target.value)
  if (v === null) return null
  if (Number.isNaN(v) || v < 0 || v > 10) {
    toast.warning('Nilai 0 sampai 10, contoh 8,2.')
    event.target.value = otherText(before)
    return before
  }
  return v
}
const otherText = (n) => (n === null || n === undefined || QUICK_SCORES.includes(n) ? '' : scoreText(n))
function summary(s) {
  const r = rows[s.id]
  if (!r.include) return normalizeLevel(s.classId) === levelId.value ? 'Tidak ikut' : `Titipan · ${normalizeLevel(s.classId) === '7' ? 'Marhalah' : `Jilid ${s.classId}`}`
  const score = scoreOf(s.id)
  const note = notesOf(s.id)
  // "Lancar" is said only when there is no note that already says how it went
  const result = r.repeat ? 'Perlu ulang' : note ? '' : 'Lancar'
  return [score === null ? 'Tanpa nilai' : `Nilai ${scoreText(score)}`, result, note, isChanged(s.id) ? 'diubah' : ''].filter(Boolean).join(' · ')
}

const chosen = computed(() => props.students.filter((s) => rows[s.id]?.include))
const removing = computed(() => props.students.filter((s) => rows[s.id] && !rows[s.id].include && drillOf(s.id)))
const everSaved = computed(() => chosen.value.length > 0 && chosen.value.every((s) => drillOf(s.id)))
const problem = computed(() => {
  if (base.value === 'jilid') return ''
  const ok = Number.isInteger(ayatFrom.value) && ayatFrom.value >= 1 && Number.isInteger(ayatTo.value) && ayatTo.value >= ayatFrom.value && ayatTo.value <= maxAyat.value
  return ok ? '' : `Ayat ${SURAHS[surah.value - 1]?.[0] || ''} hanya 1 sampai ${maxAyat.value}.`
})
// what "Lanjut semua" would do for this child (null: not in the drill)
function ownPlan(s) {
  const row = rows[s.id]
  if (!row?.include) return null
  const kind = mainKind(s.classId)
  return ownPlace({ kind, repeat: row.repeat, test: props.kps.day.value?.tests?.[s.id]?.[kind], place: props.kps.placeFor(s, kind) })
}
const toAdvance = computed(() => (advance.value ? chosen.value.filter((s) => ownPlan(s)?.ok) : []))
const canSave = computed(() => (chosen.value.length > 0 || removing.value.length > 0) && (dirty.value || !everSaved.value || toAdvance.value.length > 0))
const saveLabel = computed(() => {
  if (!chosen.value.length && removing.value.length) return `Hapus drill ${removing.value.length} santri`
  if (!canSave.value && everSaved.value) return 'Drill tersimpan ✓'
  const moving = toAdvance.value.length
  if (moving) return !dirty.value && everSaved.value ? `Lanjutkan ${moving} santri` : `Simpan drill + Lanjut ${moving} santri`
  return `Simpan drill · ${chosen.value.length} santri`
})

async function save() {
  const day = props.kps.day.value
  if (!day || busy.value) return
  busy.value = true
  error.value = ''
  failed.value = []
  try {
    const place = base.value === 'quran' ? { base: 'quran', surah: surah.value, ayatFrom: ayatFrom.value, ayatTo: ayatTo.value } : { base: 'jilid', jilid: jilid.value, page: page.value, pageTo: pageTo.value }
    const data = await props.kps.saveDrill({
      date: day.date,
      slot: day.slot,
      ...place,
      entries: chosen.value.map((s) => ({ santriId: s.id, score: scoreOf(s.id), notes: notesOf(s.id), repeat: rows[s.id].repeat })),
      removeIds: removing.value.map((s) => s.id),
      ...(advance.value ? { advance: true } : {}),
    })
    failed.value = data.failed || []
    for (const s of chosen.value) rows[s.id].open = false
    if (!failed.value.length) markClean()
    const moved = data.advanced?.length || 0
    if (data.saved.length) toast.success(`Drill tersimpan: ${data.saved.length} santri.${moved ? ` Lanjut: ${moved} santri.` : ''}`)
    else if (data.removed.length) toast.success('Drill dihapus.')
    // who could not be moved on, apart from those already tested
    const stuck = (data.skipped || []).filter((x) => x.reason !== 'TESTED')
    if (stuck.length) {
      const names = stuck.map((x) => props.students.find((s) => s.id === x.santriId)?.name || x.santriId)
      toast.warning(`Belum bisa Lanjut: ${names.join(', ')}. Atur halamannya di "Tes satu-satu".`)
    }
    emit('saved', data.saved.map((t) => t.santriId))
  } catch (err) {
    error.value = err.response?.data?.error || 'Drill belum tersimpan. Periksa koneksi lalu coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.dr { container-type: inline-size; display: grid; gap: 12px; color: #0b3b2a; text-align: left; }
.dr-grid { display: grid; gap: 12px; }
.dr-settings { display: grid; gap: 12px; align-content: start; min-width: 0; }
.dr-card { display: grid; gap: 10px; min-width: 0; padding: 14px; border: 1px solid rgba(11, 59, 42, 0.14); border-radius: 16px; background: #fff; }
.dr h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 0.98rem; font-weight: 700; }
.dr h3 span { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 50%; background: #0a5c40; color: #fff; font-size: 0.78rem; }
.dr h3 em { color: #5b6b62; font-size: 0.8rem; font-style: normal; font-weight: 400; }
.dr-hint { margin: 0; color: #5b6b62; font-size: 0.8rem; line-height: 1.45; }
.dr-field { display: grid; gap: 4px; min-width: 0; font-size: 0.82rem; font-weight: 700; }
.dr-input { width: 100%; min-width: 0; min-height: 46px; padding: 8px 12px; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; background: #fff; font: inherit; font-size: 1rem; font-weight: 400; }
.dr-range { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dr-stepper { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; overflow: hidden; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; }
.dr-stepper button { min-height: 46px; border: 0; background: #eef4ef; color: #0a5c40; font-size: 1.25rem; font-weight: 700; cursor: pointer; }
.dr-stepper input { width: 100%; min-width: 0; border: 0; text-align: center; font-size: 1.1rem; font-weight: 700; appearance: textfield; }
.dr-stepper input::-webkit-inner-spin-button { appearance: none; }
.dr-scores { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 6px; }
.dr-scores button,
.dr-other { min-width: 0; min-height: 42px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 10px; background: #fff; color: #0b3b2a; font: inherit; font-size: 0.92rem; font-weight: 700; text-align: center; }
.dr-scores button { cursor: pointer; }
.dr-scores button[aria-pressed='true'] { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.dr-other { width: 100%; font-weight: 400; }
.dr-other:not(:placeholder-shown) { border-color: #0a5c40; font-weight: 700; }
.dr-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.dr-chips button { min-height: 36px; padding: 0 12px; border: 1px solid rgba(11, 59, 42, 0.18); border-radius: 999px; background: #fff; color: #0b3b2a; font: inherit; font-size: 0.8rem; cursor: pointer; }
.dr-chips button[aria-pressed='true'] { border-color: #0a5c40; background: #e3f1ea; color: #0a5c40; font-weight: 700; }
.dr-people ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.dr-row { display: grid; gap: 8px; min-width: 0; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.14); border-radius: 14px; }
.dr-row.is-off { background: #f6f5f0; }
.dr-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.dr-who { display: flex; flex: 1; align-items: center; gap: 12px; min-width: 0; min-height: 44px; cursor: pointer; }
.dr-who input { width: 22px; height: 22px; flex: none; accent-color: #0a5c40; }
.dr-who span { display: grid; min-width: 0; }
.dr-own { color: #0a5c40 !important; font-weight: 700; }
.dr-own.is-skip { color: #8a5a07 !important; font-weight: 400; }
.dr-advance { display: flex; gap: 12px; align-items: flex-start; padding: 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 14px; cursor: pointer; }
.dr-advance.is-on { border-color: #0a5c40; background: #eef6f1; }
.dr-advance input { width: 22px; height: 22px; flex: none; margin-top: 1px; accent-color: #0a5c40; }
.dr-advance span { display: grid; gap: 2px; min-width: 0; }
.dr-advance strong { font-size: 0.94rem; }
.dr-advance small { color: #4a5c52; font-size: 0.78rem; line-height: 1.45; }
.dr-who strong { overflow-wrap: anywhere; font-size: 0.94rem; }
.dr-who small { color: #5b6b62; font-size: 0.78rem; overflow-wrap: anywhere; }
.dr-edit { flex: none; min-width: 72px; min-height: 42px; padding: 0 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 10px; background: #fff; color: #0a5c40; font: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
.dr-edit-wide { display: none; }
.dr-quick { display: none; gap: 6px; }
.dr-row.is-open .dr-quick { display: grid; }
.dr-repeat { min-height: 42px; padding: 0 14px; border: 1.5px solid rgba(163, 38, 27, 0.3); border-radius: 10px; background: #fff; color: #a3261b; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
.dr-repeat[aria-pressed='true'] { border-color: #a3261b; background: #a3261b; color: #fff; }
.dr-note { display: grid; gap: 8px; }
.dr-link { justify-self: start; min-height: 36px; border: 0; background: none; color: #0a5c40; font: inherit; font-size: 0.82rem; font-weight: 700; text-decoration: underline; cursor: pointer; }
.dr-foot { position: sticky; bottom: var(--dr-bottom, calc(86px + env(safe-area-inset-bottom))); z-index: 5; display: grid; gap: 6px; }
.dr-error { margin: 0; padding: 8px 12px; border: 1px solid #f3b4ae; border-radius: 10px; background: #fdeceb; color: #8e1b12; font-size: 0.82rem; }
.dr-error span { display: block; }
.dr-save { min-height: 52px; border: 0; border-radius: 14px; background: #0a5c40; color: #fff; font: inherit; font-size: 1rem; font-weight: 700; box-shadow: 0 6px 18px -6px rgba(3, 41, 29, 0.5); cursor: pointer; }
.dr-save:disabled { background: #9db8ad; box-shadow: none; cursor: default; }
@media (min-width: 1024px) {
  .dr-foot { bottom: var(--dr-bottom, 14px); }
}
/* a wide place (laptop): the settings stay on the left, every child's scores are one tap away on the right */
@container (min-width: 720px) {
  .dr-grid { grid-template-columns: minmax(260px, 320px) minmax(0, 1fr); align-items: start; }
  /* the reading and the common score stay in view while the list is scrolled */
  .dr-settings { position: sticky; top: var(--dr-top, 12px); max-height: calc(100dvh - 104px); overflow-y: auto; overscroll-behavior: contain; }
  .dr-quick { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
  .dr-edit-wide { display: inline; }
  .dr-edit-narrow { display: none; }
}
</style>
