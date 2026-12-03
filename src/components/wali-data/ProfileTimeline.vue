<template>
  <!-- "Riwayat proses" of one santri's data, oldest first (backend utils/profile_timeline.js): from the santri added to
       verified. A long story is folded in the middle; the last line says what is being waited for, or that it is done. -->
  <ol class="pt" aria-label="Riwayat proses data ananda">
    <template v-for="(s, i) in shown" :key="s.fold ? 'fold' : i">
      <li v-if="s.fold" class="pt-fold">
        <button type="button" class="pt-more" @click="all = true">Tampilkan {{ s.fold }} langkah di antaranya</button>
      </li>
      <li v-else class="pt-step" :class="`is-${s.tone}`">
        <span class="pt-dot" aria-hidden="true"><LineIcon :name="ICON[s.tone] || 'info'" :size="14" :stroke="2.6" /></span>
        <div class="pt-body">
          <strong>{{ s.title }}</strong>
          <span class="pt-meta">
            <time :datetime="String(s.at)" :title="fullDateTime(s.at)">{{ shortDateTime(s.at, now) }}</time><template v-if="s.by"> · {{ s.by }}</template>
          </span>
          <p v-if="s.note" class="pt-note">{{ s.note }}</p>
        </div>
      </li>
    </template>
    <li v-if="next" class="pt-step is-next">
      <span class="pt-dot" aria-hidden="true"><LineIcon name="clock" :size="14" :stroke="2.6" /></span>
      <div class="pt-body"><strong>{{ next }}</strong></div>
    </li>
    <li v-else-if="!steps.length" class="pt-empty">Belum ada riwayat.</li>
  </ol>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import LineIcon from '@/components/LineIcon.vue'
import { shortDateTime, fullDateTime } from '@/utils/timeAgo'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  next: { type: String, default: '' }, // what is being waited for ('' = done)
  now: { type: Date, default: () => new Date() },
})
const ICON = { start: 'plus', wali: 'users', wait: 'clock', fix: 'pencil', ok: 'check', off: 'x', note: 'info' }
const HEAD = 3
const TAIL = 4
const all = ref(false)
watch(() => props.steps, () => (all.value = false))
const shown = computed(() => {
  const hidden = props.steps.length - HEAD - TAIL
  if (all.value || hidden < 2) return props.steps
  return [...props.steps.slice(0, HEAD), { fold: hidden }, ...props.steps.slice(-TAIL)]
})
</script>

<style scoped>
.pt {
  margin: 0;
  padding: 0;
  list-style: none;
}
.pt-step {
  position: relative;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  gap: 12px;
  padding-bottom: 16px;
}
.pt-step:last-child {
  padding-bottom: 0;
}
/* the line to the next step */
.pt-step:not(:last-child)::before,
.pt-fold::before {
  content: '';
  position: absolute;
  left: 14px;
  top: 30px;
  bottom: 0;
  width: 2px;
  background: #d5e2da;
}
.pt-dot {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #e6eeea;
  color: #3b4a42;
}
.is-wali .pt-dot {
  background: #e6f0fb;
  color: #1d4f8a;
}
.is-wait .pt-dot,
.is-fix .pt-dot {
  background: #fef3c7;
  color: #7c3a0d;
}
.is-ok .pt-dot {
  background: #0a5c40;
  color: #fcd34d;
}
.is-next .pt-dot {
  background: #fff;
  border: 2px dashed #b9cdc1;
  color: #6b7a72;
}
.is-next strong {
  color: #475a50;
}
.pt-body {
  display: grid;
  gap: 1px;
  padding-top: 4px;
  min-width: 0;
}
.pt-body strong {
  font-size: 0.95rem;
  line-height: 1.35;
}
.is-ok .pt-body strong {
  color: #0a5c40;
}
.pt-meta {
  font-size: 0.84rem;
  color: #5b6b62;
}
.pt-note {
  margin: 4px 0 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: #f4f7f5;
  font-size: 0.86rem;
  line-height: 1.45;
  color: #31463c;
  overflow-wrap: anywhere;
}
.pt-fold {
  position: relative;
  padding: 0 0 16px 42px;
}
.pt-fold::before {
  top: 0;
}
.pt-more {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(10, 92, 64, 0.25);
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  color: #0a5c40;
  cursor: pointer;
}
.pt-more:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
.pt-empty {
  color: #5b6b62;
  font-size: 0.9rem;
}
</style>
