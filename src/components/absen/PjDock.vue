<template>
  <!-- PJ Absen, the panel that stays at the bottom of Absen Santri (above the phone's bottom bar) while something has to be
       held first. mode: 'open' nobody opened this sesi yet, 'join' it has a PJ but this teacher is not marked hadir,
       'takeover' the PJ turned out to be absent. The page dims its list meanwhile; a tap on a status that cannot be
       marked yet comes here as `nudge`. -->
  <section class="pd" :class="[`is-${mode}`, { 'is-bump': bump }]" :aria-label="title" @animationend.self="bump = false">
    <p v-if="hint" class="pd-hint" role="status">
      <span aria-hidden="true">👇</span> Tahan tombol ini dulu untuk mulai absen
    </p>
    <h2 class="pd-title">{{ title }}</h2>
    <p class="pd-lead">{{ lead }}</p>
    <p v-if="error" class="pd-error" role="alert">
      {{ error }}
      <router-link v-if="errorCode === 'GURU_NOT_HADIR'" to="/dashboard/attendance" class="pd-link">Buka Absensi</router-link>
    </p>
    <HoldConfirm
      :label="holdLabel"
      sub="Tekan dan tahan sampai penuh"
      :busy-label="busyLabel"
      :busy="busy"
      tone="gold"
      :duration="PJ_HOLD_MS"
      attention
      pulses
      @progress="fx.holding"
      @release="fx.release"
      @confirm="submit"
    />
    <div class="pd-foot">
      <details v-if="mode !== 'join'" class="pd-more">
        <summary>Apa tugas PJ?</summary>
        <ul>
          <li>Memimpin absen awal sesi {{ slotLabel }} saat doa pembuka.</li>
          <li>Santri yang belum terlihat boleh dikosongkan dulu, nanti dipastikan guru KBM-nya.</li>
          <li>Bila guru jilidnya tidak masuk, santri yang masih kosong menjadi tanggung jawab PJ.</li>
        </ul>
      </details>
      <button v-if="mode === 'takeover'" type="button" class="pd-skip" :disabled="busy" @click="emit('skip')">
        {{ needsHadir ? 'Hanya bantu absen' : 'Nanti saja' }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { PJ_HOLD_MS } from '@/composables/usePjFx'
import { usePjActions } from '@/composables/usePjActions'
import HoldConfirm from './HoldConfirm.vue'

const props = defineProps({
  mode: { type: String, required: true },
  date: { type: String, required: true },
  slot: { type: String, required: true },
  slotLabel: { type: String, required: true },
  pj: { type: Object, default: null },
  needsHadir: { type: Boolean, default: false },
  early: { type: Boolean, default: false },
  nudge: { type: Number, default: 0 }, // counts the taps on a status that cannot be marked yet
})
// opened: the sesi was opened or joined (null: refused because the page is an old one); taken: taken over; skip: not now
const emit = defineEmits(['opened', 'taken', 'skip'])

const { busy, error, errorCode, fx, openSesi, takeOver, isStale } = usePjActions()
const hint = ref(false)
const bump = ref(false)
let hintTimer = null

const ownHadir = computed(() => `Kehadiran Antum hari ini ikut tercatat${props.early ? ` sebagai datang awal, bantu sesi ${props.slotLabel}` : ''}.`)
const title = computed(() =>
  ({
    open: `Sesi ${props.slotLabel} belum punya PJ`,
    takeover: `Sesi ${props.slotLabel} perlu PJ baru`,
    join: `Bantu absen sesi ${props.slotLabel}`,
  })[props.mode],
)
const lead = computed(() => {
  if (props.mode === 'open') return props.needsHadir ? ownHadir.value : 'Jadilah PJ supaya absen bisa dimulai.'
  if (props.mode === 'takeover') return `${props.pj?.guruName || 'PJ-nya'} tercatat ${props.pj?.absent || 'tidak hadir'}.${props.needsHadir ? ` ${ownHadir.value}` : ''}`
  return `PJ sesi ini ${props.pj?.guruName || ''}. ${ownHadir.value}`
})
const holdLabel = computed(() =>
  ({ open: 'Tahan untuk mulai absen', takeover: 'Tahan untuk ambil alih PJ', join: 'Tahan: catat hadir & bantu absen' })[props.mode],
)
const busyLabel = computed(() => ({ open: 'Membuka absen…', takeover: 'Mengambil alih…', join: 'Mencatat…' })[props.mode])

async function submit() {
  hint.value = false
  const at = { date: props.date, slot: props.slot, slotLabel: props.slotLabel }
  if (props.mode === 'takeover') {
    const { ok, data } = await takeOver({ ...at, reason: `PJ tercatat ${props.pj?.absent || 'tidak hadir'}` })
    if (ok) emit('taken', data)
    return
  }
  const { ok, data, refusal } = await openSesi({ ...at, joining: props.mode === 'join' })
  if (ok) emit('opened', data)
  else if (isStale(refusal)) emit('opened', null)
}

watch(
  () => props.nudge,
  () => {
    hint.value = true
    bump.value = true
    try {
      navigator.vibrate?.(30)
    } catch {
      /* some browsers refuse: fine */
    }
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => (hint.value = false), 6000)
  },
)
onBeforeUnmount(() => clearTimeout(hintTimer))
</script>

<style scoped>
.pd {
  position: sticky;
  bottom: calc(var(--nav-h, 0px) + var(--nav-over, 0px) + 12px);
  z-index: 20;
  margin: 18px 0 0;
  padding: 14px 14px 6px;
  border-radius: 22px;
  background: #053d2c;
  color: #fff;
  box-shadow: 0 -14px 34px -16px rgba(3, 41, 29, 0.55);
}
@media (min-width: 768px) {
  .pd {
    max-width: 560px;
    margin-inline: auto;
    padding: 18px 18px 8px;
  }
}
.pd-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: #fcd34d;
  font-size: 0.88rem;
  font-weight: 700;
  color: #4a2503;
}
.pd-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 800;
  line-height: 1.25;
  color: #fff;
}
.pd-lead {
  margin: 3px 0 12px;
  font-size: 0.88rem;
  line-height: 1.45;
  color: #dceae3;
}
.pd-error {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fef2f2;
  font-size: 0.86rem;
  font-weight: 600;
  color: #b42318;
}
.pd-link {
  margin-left: 6px;
  font-weight: 700;
  color: #0a5c40;
}
.pd-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0 12px;
  margin-top: 4px;
}
.pd-more {
  font-size: 0.86rem;
}
.pd-more[open] {
  flex: 1 1 100%;
}
.pd-more summary,
.pd-skip {
  display: flex;
  align-items: center;
  min-height: 44px;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  color: #fff;
  cursor: pointer;
}
.pd-more summary {
  list-style: none;
}
.pd-more summary::-webkit-details-marker {
  display: none;
}
.pd-more ul {
  display: grid;
  gap: 4px;
  margin: 0 0 6px;
  padding-left: 18px;
  line-height: 1.45;
  color: #dceae3;
}
.pd-skip {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
}
.pd-more summary:focus-visible,
.pd-skip:focus-visible {
  outline: 3px solid #fcd34d;
  outline-offset: 2px;
  border-radius: 8px;
}
.pd.is-bump {
  animation: pd-bump 450ms ease;
}
@keyframes pd-bump {
  30% {
    transform: scale(1.03);
  }
  60% {
    transform: scale(0.985);
  }
}
@media (prefers-reduced-motion: reduce) {
  .pd.is-bump {
    animation: none;
  }
}
</style>
