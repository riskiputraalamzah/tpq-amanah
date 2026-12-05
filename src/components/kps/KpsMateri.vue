<template>
  <!-- Materi / Kegiatan non-jilid untuk seluruh santri hadir: Tadarrus, Hafalan Doa/Hadits, Fasholatan & Wudhu,
       Tajwid, Murojaah, dll. Tidak menggeser posisi halaman Jilid ananda; tampil di Kartu Prestasi & bisa diparaf wali. -->
  <div class="km" :data-unsaved="dirty ? '1' : null">
    <div class="km-grid">
      <div class="km-settings">
        <section class="km-card">
          <h3><span>1</span> Materi / kegiatan hari ini</h3>
          <div class="km-presets" role="group" aria-label="Pilihan cepat materi">
            <button
              v-for="p in MATERI_TOPIC_PRESETS"
              :key="p.topic"
              type="button"
              :aria-pressed="topic.trim().toLowerCase() === p.topic.toLowerCase()"
              @click="pickPreset(p)"
            >
              {{ p.topic }}
            </button>
          </div>
          <label class="km-field">
            Judul materi / kegiatan
            <input
              v-model="topic"
              type="text"
              class="km-input"
              maxlength="140"
              placeholder="cth: Tadarrus Al-Qur'an, Praktek Wudhu, Doa Harian..."
            />
          </label>
          <div class="km-field">
            <span>Label di Kartu Prestasi</span>
            <div class="km-cats" role="group" aria-label="Kategori kegiatan">
              <button
                v-for="c in MATERI_CATEGORIES"
                :key="c.key"
                type="button"
                :aria-pressed="category === c.key"
                @click="category = c.key"
              >
                {{ c.label }}
              </button>
            </div>
          </div>

          <label v-if="category === 'tadarrus' || category === 'hafalan'" class="km-opt-check">
            <input v-model="withSurah" type="checkbox" />
            <span>Sertakan surat &amp; ayat tertentu <em>(opsional)</em></span>
          </label>
          <div v-if="withSurah && (category === 'tadarrus' || category === 'hafalan')" class="km-surah-box">
            <label class="km-field">
              Surat
              <select v-model.number="surah" class="km-input" @change="onSurahChange">
                <option v-for="(s, i) in SURAHS" :key="i" :value="i + 1">{{ i + 1 }}. {{ s[0] }} ({{ s[1] }} ayat)</option>
              </select>
            </label>
            <div class="km-range">
              <label class="km-field">Dari ayat<input v-model.number="ayatFrom" type="number" inputmode="numeric" class="km-input" min="1" :max="maxAyat" /></label>
              <label class="km-field">Sampai ayat<input v-model.number="ayatTo" type="number" inputmode="numeric" class="km-input" :min="ayatFrom || 1" :max="maxAyat" /></label>
            </div>
          </div>
          <p class="km-hint">Tidak menggeser halaman Jilid ananda. Otomatis tampil di Kartu Prestasi &amp; bisa diparaf wali.</p>
        </section>

        <section class="km-card">
          <h3><span>2</span> Nilai &amp; catatan <em>(boleh kosong)</em></h3>
          <div class="km-scores" role="group" aria-label="Nilai untuk semua santri">
            <button
              v-for="q in QUICK_SCORES"
              :key="q"
              type="button"
              :aria-pressed="common.score === q"
              @click="common.score = common.score === q ? null : q"
            >
              {{ scoreText(q) }}
            </button>
            <input
              :value="otherText(common.score)"
              class="km-other"
              inputmode="decimal"
              placeholder="lain"
              aria-label="Nilai lain untuk semua"
              @change="common.score = typed($event, common.score)"
            />
          </div>
          <div class="km-chips" role="group" aria-label="Catatan untuk semua santri">
            <button
              v-for="c in MATERI_NOTE_CHIPS"
              :key="c"
              type="button"
              :aria-pressed="hasChip(common.notes, c)"
              @click="common.notes = toggleChip(common.notes, c)"
            >
              {{ c }}
            </button>
          </div>
          <input
            v-model="common.notes"
            class="km-input"
            maxlength="300"
            aria-label="Catatan umum"
            placeholder="Catatan umum untuk wali (opsional)"
          />
        </section>
      </div>

      <section class="km-card km-people">
        <h3><span>3</span> Santri yang mengikuti <em>({{ chosen.length }} ikut)</em></h3>
        <p class="km-hint">Semua santri hadir dicentang otomatis. Ketuk <strong>Ubah</strong> hanya untuk santri yang nilai atau catatannya berbeda.</p>
        <ul>
          <li v-for="s in students" :key="s.id" class="km-row" :class="{ 'is-open': rows[s.id]?.open, 'is-off': !rows[s.id]?.include }">
            <template v-if="rows[s.id]">
              <div class="km-head">
                <label class="km-who">
                  <input v-model="rows[s.id].include" type="checkbox" :aria-label="`${s.name} mengikuti materi`" />
                  <span>
                    <strong>{{ s.name }}</strong>
                    <small>{{ summary(s) }}</small>
                  </span>
                </label>
                <button
                  v-if="rows[s.id].include"
                  type="button"
                  class="km-edit"
                  :aria-expanded="rows[s.id].open"
                  @click="rows[s.id].open = !rows[s.id].open"
                >
                  {{ rows[s.id].open ? 'Selesai' : 'Ubah' }}
                </button>
              </div>
              <div v-if="rows[s.id].include && rows[s.id].open" class="km-detail">
                <div class="km-scores" role="group" :aria-label="`Nilai ${s.name}`">
                  <button
                    v-for="q in QUICK_SCORES"
                    :key="q"
                    type="button"
                    :aria-pressed="scoreOf(s.id) === q"
                    @click="pick(s.id, q)"
                  >
                    {{ scoreText(q) }}
                  </button>
                  <input
                    :value="otherText(scoreOf(s.id))"
                    class="km-other"
                    inputmode="decimal"
                    placeholder="lain"
                    :aria-label="`Nilai lain ${s.name}`"
                    @change="setScore(s.id, typed($event, scoreOf(s.id)))"
                  />
                </div>
                <button type="button" class="km-repeat" :aria-pressed="rows[s.id].repeat" @click="rows[s.id].repeat = !rows[s.id].repeat">
                  {{ repeatLabel }}
                </button>
                <div class="km-chips" role="group" :aria-label="`Catatan ${s.name}`">
                  <button
                    v-for="c in MATERI_NOTE_CHIPS"
                    :key="c"
                    type="button"
                    :aria-pressed="hasChip(notesOf(s.id), c)"
                    @click="setNotes(s.id, toggleChip(notesOf(s.id), c))"
                  >
                    {{ c }}
                  </button>
                </div>
                <input
                  :value="notesOf(s.id)"
                  class="km-input"
                  maxlength="300"
                  :aria-label="`Catatan khusus ${s.name}`"
                  placeholder="Catatan khusus ananda"
                  @input="setNotes(s.id, $event.target.value)"
                />
                <button v-if="isChanged(s.id)" type="button" class="km-link" @click="follow(s.id)">Samakan dengan yang lain</button>
              </div>
            </template>
          </li>
        </ul>
      </section>
    </div>

    <div class="km-foot">
      <p v-if="failed.length" class="km-error" role="alert">
        Belum tersimpan:
        <span v-for="f in failed" :key="f.santriId">{{ f.error }}</span>
      </p>
      <p v-if="error" class="km-error" role="alert">{{ error }}</p>
      <p v-if="problem" class="km-error">{{ problem }}</p>
      <button type="button" class="km-save" :disabled="busy || !!problem || !canSave" @click="save">
        {{ busy ? 'Menyimpan…' : saveLabel }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useToast } from '@/composables/useToast'
import {
  MATERI_CATEGORIES,
  MATERI_TOPIC_PRESETS,
  MATERI_NOTE_CHIPS,
  QUICK_SCORES,
  parseScore,
  scoreText,
  inferMateriCategory,
} from '@/utils/kps'
import { SURAHS, ayatCount } from '@/utils/surahs'
import { commonOf, toggleChip, hasChip } from '@/utils/kpsDrill'

const props = defineProps({
  students: { type: Array, required: true }, // [{ id, name, classId }]
  kps: { type: Object, required: true },
  defaultTopic: { type: String, default: '' },
  defaultCategory: { type: String, default: '' },
})
const emit = defineEmits(['saved'])
const toast = useToast()

const topic = ref('')
const category = ref('materi')
const withSurah = ref(false)
const surah = ref(1)
const ayatFrom = ref(1)
const ayatTo = ref(1)
const common = reactive({ score: null, notes: '' })
const rows = reactive({})
const busy = ref(false)
const error = ref('')
const failed = ref([])
const baseline = ref(null)

const materiOf = (id) => props.kps.day.value?.tests?.[id]?.materi || null
const maxAyat = computed(() => ayatCount(surah.value) || 1)

const repeatLabel = computed(() => {
  if (category.value === 'hafalan') return 'Perlu murojaah'
  if (category.value === 'tadarrus') return 'Perlu diulang'
  return 'Perlu latihan'
})

function pickPreset(p) {
  topic.value = p.topic
  category.value = p.category
}

function onSurahChange() {
  ayatFrom.value = 1
  ayatTo.value = Math.min(maxAyat.value, ayatTo.value || 1)
}

const headNow = () => JSON.stringify([topic.value.trim(), category.value, withSurah.value, surah.value, ayatFrom.value, ayatTo.value, common.score, common.notes])
const rowNow = (r) => JSON.stringify([r.include, r.score === undefined ? 'follow' : r.score, r.notes === undefined ? 'follow' : r.notes, r.repeat])
const markClean = () => (baseline.value = { head: headNow(), rows: Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, rowNow(r)])) })
const dirty = computed(() => {
  const b = baseline.value
  if (!b) return false
  return headNow() !== b.head || props.students.some((s) => rows[s.id] && rowNow(rows[s.id]) !== b.rows[s.id])
})

function start() {
  const day = props.kps.day.value
  if (!day) return
  const saved = props.students.map((s) => materiOf(s.id)).filter(Boolean)
  if (saved.length) {
    topic.value = saved[0].topic || props.defaultTopic || ''
    category.value = inferMateriCategory(topic.value, saved[0].category || props.defaultCategory)
    withSurah.value = Boolean(saved[0].surah)
    if (saved[0].surah) {
      surah.value = Number(saved[0].surah)
      ayatFrom.value = Number(saved[0].ayatFrom || 1)
      ayatTo.value = Number(saved[0].ayatTo || ayatFrom.value)
    }
  } else {
    topic.value = props.defaultTopic || ''
    category.value = inferMateriCategory(topic.value, props.defaultCategory || 'materi')
    withSurah.value = false
  }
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
    const t = materiOf(s.id)
    const row = { include: t ? true : !hasSaved, repeat: t?.result === 'ulang', open: false }
    if (t && (t.score ?? null) !== common.score) row.score = t.score ?? null
    if (t && (t.notes || '') !== common.notes) row.notes = t.notes || ''
    rows[s.id] = row
    if (baseline.value) baseline.value = { ...baseline.value, rows: { ...baseline.value.rows, [s.id]: rowNow(row) } }
  }
}

watch(() => !!props.kps.day.value, (ok) => ok && !baseline.value && start(), { immediate: true })
watch(
  () => props.students.map((s) => s.id).join(','),
  () => {
    if (!baseline.value) return start()
    addMissing(props.students.some((s) => materiOf(s.id)))
  },
)
watch(
  () => [props.defaultTopic, props.defaultCategory],
  ([t, c]) => {
    const anySaved = props.students.some((s) => materiOf(s.id))
    if (anySaved) return
    if (t && !topic.value.trim()) topic.value = t
    if (c) category.value = inferMateriCategory(topic.value, c)
  },
)

const scoreOf = (id) => (rows[id].score !== undefined ? rows[id].score : common.score)
const notesOf = (id) => (rows[id].notes !== undefined ? rows[id].notes : common.notes)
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

function typed(event, before) {
  const v = parseScore(event.target.value)
  if (v === null) return null
  if (Number.isNaN(v) || v < 0 || v > 10) {
    toast.warning('Nilai 0 sampai 10, contoh 8,5.')
    event.target.value = otherText(before)
    return before
  }
  return v
}
const otherText = (n) => (n === null || n === undefined || QUICK_SCORES.includes(n) ? '' : scoreText(n))

function summary(s) {
  const r = rows[s.id]
  if (!r.include) return 'Tidak dicatat'
  const score = scoreOf(s.id)
  const note = notesOf(s.id)
  const status = r.repeat ? repeatLabel.value : note ? '' : category.value === 'tadarrus' ? 'Lancar' : 'Baik'
  return [score === null ? 'Tanpa nilai' : `Nilai ${scoreText(score)}`, status, note, isChanged(s.id) ? 'diubah' : ''].filter(Boolean).join(' · ')
}

const chosen = computed(() => props.students.filter((s) => rows[s.id]?.include))
const removing = computed(() => props.students.filter((s) => rows[s.id] && !rows[s.id].include && materiOf(s.id)))
const everSaved = computed(() => chosen.value.length > 0 && chosen.value.every((s) => materiOf(s.id)))

const problem = computed(() => {
  if (chosen.value.length > 0 && topic.value.trim().length < 2) return 'Pilih atau tulis judul materi / kegiatan terlebih dahulu.'
  if (withSurah.value && (category.value === 'tadarrus' || category.value === 'hafalan')) {
    const ok = Number.isInteger(ayatFrom.value) && ayatFrom.value >= 1 && Number.isInteger(ayatTo.value) && ayatTo.value >= ayatFrom.value && ayatTo.value <= maxAyat.value
    if (!ok) return `Ayat ${SURAHS[surah.value - 1]?.[0] || ''} hanya 1 sampai ${maxAyat.value}.`
  }
  return ''
})

const canSave = computed(() => (chosen.value.length > 0 || removing.value.length > 0) && (dirty.value || !everSaved.value))
const saveLabel = computed(() => {
  if (!chosen.value.length && removing.value.length) return `Hapus catatan ${removing.value.length} santri`
  if (!canSave.value && everSaved.value) return 'Tersimpan di Kartu Prestasi ✓'
  return `Simpan ke Kartu Prestasi · ${chosen.value.length} santri`
})

async function save() {
  const day = props.kps.day.value
  if (!day || busy.value || problem.value) return
  busy.value = true
  error.value = ''
  failed.value = []
  try {
    const surahPayload = withSurah.value && (category.value === 'tadarrus' || category.value === 'hafalan')
      ? { surah: surah.value, ayatFrom: ayatFrom.value, ayatTo: ayatTo.value }
      : {}
    const data = await props.kps.saveMateri({
      date: day.date,
      slot: day.slot,
      topic: topic.value.trim(),
      category: category.value,
      ...surahPayload,
      entries: chosen.value.map((s) => ({
        santriId: s.id,
        score: scoreOf(s.id),
        notes: notesOf(s.id),
        repeat: rows[s.id].repeat,
      })),
      removeIds: removing.value.map((s) => s.id),
    })
    failed.value = data.failed || []
    for (const s of chosen.value) rows[s.id].open = false
    if (!failed.value.length) markClean()
    if (data.saved.length) toast.success(`Tersimpan ke Kartu Prestasi: ${data.saved.length} santri.`)
    else if (data.removed.length) toast.success('Catatan materi dihapus.')
    emit('saved', { ids: data.saved.map((t) => t.santriId), topic: topic.value.trim() })
  } catch (err) {
    error.value = err.response?.data?.error || 'Catatan belum tersimpan. Periksa koneksi lalu coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.km { container-type: inline-size; display: grid; gap: 12px; color: #0b3b2a; text-align: left; }
.km-grid { display: grid; gap: 12px; }
.km-settings { display: grid; gap: 12px; align-content: start; min-width: 0; }
.km-card { display: grid; gap: 10px; min-width: 0; padding: 14px; border: 1px solid rgba(11, 59, 42, 0.14); border-radius: 16px; background: #fff; }
.km h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 0.96rem; font-weight: 700; }
.km h3 span { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 50%; background: #0a5c40; color: #fff; font-size: 0.78rem; }
.km h3 em { color: #5b6b62; font-size: 0.8rem; font-style: normal; font-weight: 400; }
.km-hint { margin: 0; color: #5b6b62; font-size: 0.8rem; line-height: 1.45; }
.km-field { display: grid; gap: 5px; min-width: 0; font-size: 0.82rem; font-weight: 700; }
.km-input { width: 100%; min-width: 0; min-height: 46px; padding: 8px 12px; border: 1.5px solid rgba(11, 59, 42, 0.2); border-radius: 12px; background: #fff; font: inherit; font-size: 0.96rem; color: #0b3b2a; box-sizing: border-box; }
.km-input:focus { outline: none; border-color: #0a5c40; box-shadow: 0 0 0 3px rgba(10, 92, 64, 0.14); }
.km-presets, .km-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.km-presets button, .km-chips button { min-height: 36px; padding: 5px 12px; border: 1px solid rgba(11, 59, 42, 0.18); border-radius: 999px; background: #fff; color: #0b3b2a; font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.km-presets button[aria-pressed='true'], .km-chips button[aria-pressed='true'] { border-color: #0a5c40; background: #dff1e7; color: #0a5c40; font-weight: 700; }
.km-cats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
@media (max-width: 420px) { .km-cats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.km-cats button { min-height: 40px; border-radius: 10px; border: 1.5px solid rgba(11, 59, 42, 0.18); background: #fff; color: #33413a; font: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
.km-cats button[aria-pressed='true'] { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.km-opt-check { display: flex; align-items: center; gap: 9px; font-size: 0.84rem; font-weight: 600; color: #2d4439; cursor: pointer; min-height: 36px; }
.km-opt-check input { width: 19px; height: 19px; accent-color: #0a5c40; flex: none; }
.km-opt-check em { font-style: normal; color: #5b6b62; font-weight: 400; }
.km-surah-box { display: grid; gap: 8px; padding: 10px; border-radius: 12px; background: #f6f9f7; border: 1px solid rgba(11, 59, 42, 0.12); }
.km-range { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.km-scores { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 6px; }
.km-scores button, .km-other { min-width: 0; min-height: 42px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 10px; background: #fff; color: #0b3b2a; font: inherit; font-size: 0.9rem; font-weight: 700; text-align: center; }
.km-scores button { cursor: pointer; }
.km-scores button[aria-pressed='true'] { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.km-other { width: 100%; font-weight: 400; }
.km-people ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.km-row { display: grid; gap: 8px; min-width: 0; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.14); border-radius: 14px; }
.km-row.is-off { background: #f6f5f0; }
.km-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.km-who { display: flex; flex: 1; align-items: center; gap: 12px; min-width: 0; min-height: 44px; cursor: pointer; }
.km-who input { width: 22px; height: 22px; flex: none; accent-color: #0a5c40; }
.km-who span { display: grid; min-width: 0; }
.km-who strong { overflow-wrap: anywhere; font-size: 0.94rem; }
.km-who small { color: #5b6b62; font-size: 0.78rem; overflow-wrap: anywhere; }
.km-edit { flex: none; min-width: 68px; min-height: 42px; padding: 0 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 10px; background: #fff; color: #0a5c40; font: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; }
.km-detail { display: grid; gap: 8px; padding-top: 6px; border-top: 1px dashed rgba(11, 59, 42, 0.15); }
.km-repeat { min-height: 42px; padding: 0 14px; border: 1.5px solid rgba(163, 38, 27, 0.3); border-radius: 10px; background: #fff; color: #a3261b; font: inherit; font-size: 0.85rem; font-weight: 700; cursor: pointer; }
.km-repeat[aria-pressed='true'] { border-color: #a3261b; background: #a3261b; color: #fff; }
.km-link { justify-self: start; min-height: 36px; border: 0; background: none; color: #0a5c40; font: inherit; font-size: 0.82rem; font-weight: 700; text-decoration: underline; cursor: pointer; }
.km-foot { position: sticky; bottom: var(--dr-bottom, calc(86px + env(safe-area-inset-bottom))); z-index: 5; display: grid; gap: 6px; }
.km-error { margin: 0; padding: 8px 12px; border: 1px solid #f3b4ae; border-radius: 10px; background: #fdeceb; color: #8e1b12; font-size: 0.82rem; }
.km-save { min-height: 52px; border: 0; border-radius: 14px; background: #0a5c40; color: #fff; font: inherit; font-size: 1rem; font-weight: 700; box-shadow: 0 6px 18px -6px rgba(3, 41, 29, 0.5); cursor: pointer; }
.km-save:disabled { background: #9db8ad; box-shadow: none; cursor: default; }
@media (min-width: 1024px) {
  .km-foot { bottom: var(--dr-bottom, 14px); }
}
@container (min-width: 720px) {
  .km-grid { grid-template-columns: minmax(270px, 340px) minmax(0, 1fr); align-items: start; }
  .km-settings { position: sticky; top: var(--dr-top, 12px); max-height: calc(100dvh - 104px); overflow-y: auto; overscroll-behavior: contain; }
}
</style>
