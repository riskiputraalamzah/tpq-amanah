<template>
  <!-- One child's reading test inside a KBM: the place, Lanjut / Ulang (saved at the tap), and the full form -->
  <div class="kr">
    <span v-if="!hideTitle || sub" class="kr-title"><template v-if="!hideTitle">Tes mengaji</template><small v-if="sub">{{ sub }}</small></span>
    <div class="kr-actions" role="group" :aria-label="`Tes mengaji ${santri.name}`">
      <button type="button" class="kr-place" :class="{ 'is-empty': !placeOk }" :aria-label="`Halaman tes ${santri.name}: ${placeLabel}`" @click="emit('open', santri, kind)">{{ placeLabel }}</button>
      <button type="button" class="kr-btn is-lanjut" :aria-pressed="result === 'lanjut'" @click="tap('lanjut')">Lanjut</button>
      <button type="button" class="kr-btn is-ulang" :aria-pressed="result === 'ulang'" @click="tap('ulang')">Ulang</button>
      <button type="button" class="kr-more" :aria-label="`Nilai dan catatan tes ${santri.name}`" @click="emit('open', santri, kind)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { mainKind, placeChip, scoreText, shortDay } from '@/utils/kps'

const props = defineProps({
  santri: { type: Object, required: true }, // { id, name, classId }
  kps: { type: Object, required: true }, // useKpsDay(), loaded for this day and sesi
  hideTitle: { type: Boolean, default: false }, // on a page already called "Tes mengaji"
  activeKind: { type: String, default: '' }, // optional override: 'jilid' | 'quran' | 'hafalan'
})
const emit = defineEmits(['open', 'tested'])

const kind = computed(() => props.activeKind || mainKind(props.santri.classId))
const tests = computed(() => props.kps.day.value?.tests?.[props.santri.id] || {})
const test = computed(() => tests.value[kind.value] || null)
const result = computed(() => test.value?.result || '')
const place = computed(() => props.kps.placeFor(props.santri, kind.value))
const placeOk = computed(() => !!place.value && !place.value.done)
const placeLabel = computed(() => (placeOk.value ? placeChip(kind.value, place.value) : kind.value === 'jilid' ? 'Atur hal.' : 'Atur surat'))
// what was written today, else the last test
const sub = computed(() => {
  const t = test.value
  const others = Object.values(tests.value).filter((x) => x !== t && x.kind !== 'drill' && x.kind !== 'materi')
  const drill = tests.value.drill
  const materi = tests.value.materi
  const drilled = drill ? `Drill ✓ ${drill.score !== null && drill.score !== undefined ? scoreText(drill.score) : drill.result === 'ulang' ? 'perlu ulang' : 'lancar'}` : ''
  const materiText = materi ? `${materi.topic || 'Materi'} ✓` : ''
  if (t) {
    const parts = []
    if (t.score !== null && t.score !== undefined) parts.push(`Nilai ${scoreText(t.score)}${t.grade ? ` (${t.grade})` : ''}`)
    if (t.notes) parts.push(t.notes)
    if (others.length) parts.push(`+${others.length} tes lain`)
    if (drilled) parts.push(drilled)
    if (materiText) parts.push(materiText)
    return parts.join(' · ')
  }
  if (others.length || materiText) return [materiText, others.length ? `${others.length} tes lain hari ini` : '', drilled].filter(Boolean).join(' · ')
  const last = props.kps.positionOf(props.santri.id, kind.value)?.last
  return [drilled, last ? `Terakhir: ${last.text} · ${last.result === 'lanjut' ? 'Lanjut' : 'Ulang'} · ${shortDay(last.date)}` : ''].filter(Boolean).join(' · ')
})

function tap(value) {
  const done = props.kps.quick(props.santri, value, kind.value)
  if (done === 'need-place') emit('open', props.santri, kind.value)
  else if (done === 'saved') emit('tested', props.santri.id)
}
</script>

<style scoped>
.kr { display: grid; gap: 6px; width: 100%; padding-top: 8px; border-top: 1px dashed rgba(11, 59, 42, 0.18); text-align: left; }
.kr-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; color: #0a5c40; font-size: 0.78rem; font-weight: 700; }
.kr-title small { color: #5b6b62; font-size: 0.76rem; font-weight: 400; }
.kr-actions { display: grid; grid-template-columns: minmax(76px, 1.1fr) repeat(2, minmax(0, 1fr)) 46px; gap: 6px; max-width: 460px; }
.kr button { min-height: 44px; border-radius: 10px; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
.kr button:focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
.kr-place { overflow: hidden; padding: 0 8px; border: 1.5px dashed rgba(11, 59, 42, 0.28); background: #f6f3ec; color: #0b3b2a; text-overflow: ellipsis; white-space: nowrap; }
.kr-place.is-empty { border-color: #d8a24a; background: #fffaeb; color: #7c3a0d; }
.kr-btn { border: 1.5px solid rgba(11, 59, 42, 0.18); background: #fff; }
.kr-btn.is-lanjut { color: #0a5c40; }
.kr-btn.is-ulang { color: #a3261b; }
.kr-btn.is-lanjut[aria-pressed='true'] { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.kr-btn.is-ulang[aria-pressed='true'] { border-color: #a3261b; background: #a3261b; color: #fff; }
.kr-more { display: grid; place-items: center; border: 1.5px solid rgba(11, 59, 42, 0.18); background: #fff; color: #0b3b2a; }
</style>
