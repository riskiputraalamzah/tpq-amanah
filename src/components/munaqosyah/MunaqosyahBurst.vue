<template>
  <!-- one shower of gold stars when the results appear on a page that was waiting for them -->
  <div v-if="show" class="mqb" aria-hidden="true">
    <svg v-for="p in PIECES" :key="p.id" viewBox="0 0 24 24" :style="p.style">
      <path d="M12 1l2.6 6.2L21 5l-2.2 6.4L25 12l-6.2.6L21 19l-6.4-2.2L12 23l-2.6-6.2L3 19l2.2-6.4L-1 12l6.2-.6L3 5l6.4 2.2Z" />
    </svg>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const COLORS = ['#fbbf24', '#f59e0b', '#fde68a', '#10b981', '#0a5c40']
const PIECES = Array.from({ length: 36 }, (_, id) => {
  const size = 8 + ((id * 7) % 14)
  return {
    id,
    style: {
      left: `${(id * 37) % 100}%`,
      width: `${size}px`,
      height: `${size}px`,
      fill: COLORS[id % COLORS.length],
      animationDelay: `${((id * 13) % 30) / 25}s`,
      animationDuration: `${2.2 + ((id * 11) % 14) / 10}s`,
      '--drift': `${((id * 29) % 80) - 40}px`,
    },
  }
})

const show = ref(true)
let timer = null
onMounted(() => {
  timer = setTimeout(() => (show.value = false), 5200)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.mqb { position: fixed; inset: 0; z-index: 50; overflow: hidden; pointer-events: none; }
.mqb svg { position: absolute; top: -30px; animation: mqb-fall cubic-bezier(0.3, 0.5, 0.6, 1) both; }
@keyframes mqb-fall {
  0% { opacity: 0; transform: translate(0, 0) rotate(0); }
  10% { opacity: 1; }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--drift), 105vh) rotate(320deg); }
}
@media (prefers-reduced-motion: reduce) {
  .mqb { display: none; }
}
</style>
