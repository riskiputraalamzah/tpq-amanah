<template>
  <!-- The public result page before the announcement: a calm night stage with a live countdown, the date, where things
       stand, and a du'a. At zero it asks the page to load again until the results are there. -->
  <section class="mqw mqp-empty" :aria-labelledby="'mqw-title'">
    <span v-for="s in STARS" :key="s.id" class="mqw-twinkle" :style="s.style" aria-hidden="true"></span>

    <div class="mqw-medal" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle class="mqw-ring" cx="100" cy="100" r="95" />
        <g class="mqw-star">
          <rect x="45" y="45" width="110" height="110" rx="6" />
          <rect x="45" y="45" width="110" height="110" rx="6" transform="rotate(45 100 100)" />
        </g>
        <circle class="mqw-core" cx="100" cy="100" r="44" />
        <!-- an open mushaf on its stand -->
        <g class="mqw-book">
          <path d="M100 88c-8-6-17-7-25-5v27c8-2 17-1 25 5 8-6 17-7 25-5V83c-8-2-17-1-25 5Z" />
          <path d="M100 88v27" />
          <path d="m84 119 32 12M116 119l-32 12" />
        </g>
      </svg>
    </div>

    <h1 id="mqw-title" class="mqw-title">{{ heading }}</h1>
    <p class="mqw-sub">{{ sub }}</p>
    <p v-if="meta" class="mqw-meta">{{ meta }}</p>

    <template v-if="target">
      <div v-if="left > 0" class="mqw-count" role="timer" :aria-label="spoken">
        <div v-for="u in units" :key="u.label" class="mqw-unit" aria-hidden="true">
          <span class="mqw-digits"><span :key="u.value" class="mqw-roll">{{ u.value }}</span></span>
          <small>{{ u.label }}</small>
        </div>
      </div>
      <div v-else class="mqw-opening" role="status">
        <span class="mqw-spin" aria-hidden="true"></span>
        <strong>{{ tries > 6 ? 'Hasil sedang disiapkan' : 'Membuka hasil…' }}</strong>
        <button v-if="tries > 6" type="button" @click="ask">Muat ulang</button>
      </div>

      <div class="mqw-card">
        <h2>Hasil diumumkan</h2>
        <p class="mqp-when">
          <span>{{ dateText }}</span>
          <strong>pukul {{ timeText }} WIB</strong>
        </p>
        <ol class="mqw-steps" aria-label="Tahapan">
          <li class="is-done">
            <span class="mqw-dot" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="5 13 10 18 19 7" /></svg></span>
            Tes selesai
          </li>
          <li class="is-done">
            <span class="mqw-dot" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="5 13 10 18 19 7" /></svg></span>
            Nilai lengkap
          </li>
          <li class="is-now" aria-current="step">
            <span class="mqw-dot" aria-hidden="true"></span>
            Pengumuman
          </li>
        </ol>
        <p class="mqw-help">Simpan link ini. Hasilnya terbuka sendiri di halaman ini pada jam tersebut.</p>
      </div>
    </template>

    <div v-else class="mqw-card">
      <h2>Hasil belum diumumkan</h2>
      <p class="mqw-help">Silakan buka link ini lagi setelah pengumuman dari TPQ.</p>
    </div>

    <figure class="mqw-dua">
      <blockquote lang="ar" dir="rtl">رَّبِّ زِدْنِي عِلْمًا</blockquote>
      <figcaption>
        “Ya Tuhanku, tambahkanlah ilmu kepadaku.”
        <small>QS. Ṭāhā: 114</small>
      </figcaption>
    </figure>
    <p class="mqw-wish">Semoga Allah memberikan hasil terbaik untuk ananda.</p>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  heading: { type: String, required: true },
  sub: { type: String, default: '' },
  meta: { type: String, default: '' },
  target: { type: String, default: '' }, // ISO time of the announcement ('' = not scheduled)
  offset: { type: Number, default: 0 }, // server clock minus phone clock (ms)
})
const emit = defineEmits(['due'])

// fixed sky: the same stars every visit, no layout work
const STARS = [
  [8, 6, 3, 0], [86, 9, 2, 1.3], [18, 19, 2, 2.1], [93, 27, 3, 0.6], [5, 38, 2, 1.8],
  [78, 3, 2, 2.6], [30, 4, 2, 0.9], [96, 52, 2, 2.3], [3, 63, 3, 1.1], [66, 17, 2, 3.1],
].map(([x, y, size, delay], id) => ({ id, style: { left: `${x}%`, top: `${y}%`, width: `${size}px`, height: `${size}px`, animationDelay: `${delay}s` } }))

const clock = ref(Date.now())
const tries = ref(0)
let ticker = null
let nextAsk = 0

const targetMs = computed(() => (props.target ? new Date(props.target).getTime() : 0))
const left = computed(() => Math.max(0, targetMs.value - (clock.value + props.offset)))
const parts = computed(() => {
  const s = Math.ceil(left.value / 1000)
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 }
})
const units = computed(() => {
  const p = parts.value
  const two = (n) => String(n).padStart(2, '0')
  return [
    ...(p.days ? [{ label: 'Hari', value: String(p.days) }] : []),
    { label: 'Jam', value: two(p.hours) },
    { label: 'Menit', value: two(p.minutes) },
    { label: 'Detik', value: two(p.seconds) },
  ]
})
// read once by a screen reader, without the seconds ticking
const spoken = computed(() => {
  const p = parts.value
  return `Pengumuman dalam ${p.days ? `${p.days} hari ` : ''}${p.hours} jam ${p.minutes} menit`
})

const format = (options) => new Date(props.target).toLocaleString('id-ID', { ...options, timeZone: 'Asia/Jakarta' })
const dateText = computed(() => format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
const timeText = computed(() => format({ hour: '2-digit', minute: '2-digit' }))

// at zero: ask for the results after a moment, then every 10 s, later once a minute
function ask() {
  tries.value += 1
  nextAsk = Date.now() + (tries.value > 6 ? 60000 : 10000)
  emit('due')
}
function tick() {
  clock.value = Date.now()
  if (!targetMs.value || left.value > 0) return
  if (!nextAsk) nextAsk = Date.now() + 3000
  else if (Date.now() >= nextAsk) ask()
}
watch(targetMs, () => {
  tries.value = 0
  nextAsk = 0
})

onMounted(() => {
  tick()
  ticker = setInterval(tick, 500)
})
onBeforeUnmount(() => clearInterval(ticker))
</script>

<style scoped>
.mqw {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 18px 0 8px;
  color: #fff;
  text-align: center;
}
.mqw-twinkle {
  position: absolute;
  border-radius: 50%;
  background: #fde68a;
  opacity: 0.35;
  animation: mqw-twinkle 3.6s ease-in-out infinite;
  pointer-events: none;
}
.mqw-medal { width: min(168px, 44vw); animation: mqw-rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
.mqw-medal svg { display: block; width: 100%; overflow: visible; fill: none; stroke-linejoin: round; stroke-linecap: round; }
.mqw-ring { stroke: rgba(252, 211, 77, 0.45); stroke-width: 2; stroke-dasharray: 1 13; transform-origin: 100px 100px; animation: mqw-turn 40s linear infinite reverse; }
.mqw-star { transform-origin: 100px 100px; animation: mqw-turn 60s linear infinite; }
.mqw-star rect { stroke: rgba(252, 211, 77, 0.75); stroke-width: 1.6; fill: rgba(252, 211, 77, 0.05); }
.mqw-core { fill: #0a5c40; stroke: #fcd34d; stroke-width: 2.5; }
.mqw-book path { stroke: #fde68a; stroke-width: 3; }

.mqw-title { margin: 10px 0 0; font-size: clamp(1.5rem, 7vw, 2rem); font-weight: 700; line-height: 1.2; text-wrap: balance; overflow-wrap: anywhere; }
.mqw-sub { margin: 0; color: #fcd34d; font-weight: 700; font-size: 0.92rem; }
.mqw-meta { margin: 0; max-width: 34ch; color: #bfe0cf; font-size: 0.86rem; line-height: 1.5; }

.mqw-count { display: flex; justify-content: center; gap: 8px; width: 100%; margin: 14px 0 6px; }
.mqw-unit {
  display: grid;
  gap: 2px;
  flex: 1 1 0;
  max-width: 92px;
  padding: 10px 4px 8px;
  border: 1px solid rgba(252, 211, 77, 0.35);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.07);
}
.mqw-digits { display: block; overflow: hidden; height: 2.6rem; }
.mqw-roll {
  display: block;
  font-size: 2.15rem;
  font-weight: 700;
  line-height: 2.6rem;
  font-variant-numeric: tabular-nums;
  animation: mqw-roll 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}
.mqw-unit small { color: #bfe0cf; font-size: 0.74rem; font-weight: 700; }

.mqw-opening { display: grid; justify-items: center; gap: 10px; margin: 16px 0 8px; }
.mqw-opening strong { font-size: 1.15rem; color: #fde68a; }
.mqw-opening button { min-height: 44px; padding: 0 18px; border: 1px solid #fcd34d; border-radius: 12px; background: transparent; color: #fff; font-weight: 700; cursor: pointer; }
.mqw-spin { width: 36px; height: 36px; border: 3px solid rgba(252, 211, 77, 0.25); border-top-color: #fcd34d; border-radius: 50%; animation: mqw-turn 0.9s linear infinite; }

.mqw-card {
  width: 100%;
  margin-top: 8px;
  padding: 18px 16px;
  border-radius: 22px;
  background: #fbf9f3;
  color: #0b3b2a;
  box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.55);
  animation: mqw-rise 0.7s 0.12s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.mqw-card h2 { margin: 0; font-size: 0.95rem; font-weight: 700; color: #475a50; }
.mqp-when { display: grid; margin: 6px 0 0; color: #0a5c40; }
.mqp-when span { font-size: 1.2rem; font-weight: 700; text-wrap: balance; }
.mqp-when strong { font-size: 1.55rem; color: #053d2c; font-variant-numeric: tabular-nums; }
.mqw-steps { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 18px 0 14px; padding: 0; list-style: none; }
.mqw-steps li { position: relative; display: grid; justify-items: center; gap: 6px; color: #475a50; font-size: 0.78rem; font-weight: 700; }
.mqw-steps li + li::before { content: ''; position: absolute; top: 13px; right: calc(50% + 18px); width: calc(100% - 36px); height: 2px; background: #0a5c40; }
.mqw-steps li.is-now::before { background: linear-gradient(90deg, #0a5c40, #f59e0b); }
.mqw-dot { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; }
.is-done .mqw-dot { background: #0a5c40; }
.mqw-dot svg { width: 16px; height: 16px; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.is-now { color: #92400e !important; }
.is-now .mqw-dot { border: 2px solid #f59e0b; background: #fef3c7; animation: mqw-pulse 2s ease-out infinite; }
.is-now .mqw-dot::after { content: ''; width: 10px; height: 10px; border-radius: 50%; background: #b45309; }
.mqw-help { margin: 0 auto; max-width: 34ch; color: #475a50; font-size: 0.86rem; line-height: 1.55; }

.mqw-dua { margin: 18px 0 0; }
.mqw-dua blockquote { margin: 0; color: #fde68a; font-family: Amiri, serif; font-size: 2rem; line-height: 1.9; }
.mqw-dua figcaption { display: grid; gap: 2px; color: #e4f3eb; font-size: 0.9rem; line-height: 1.5; }
.mqw-dua small { color: #a7d3bd; font-size: 0.76rem; }
.mqw-wish { margin: 10px 0 0; color: #bfe0cf; font-size: 0.86rem; }

@keyframes mqw-turn { to { transform: rotate(360deg); } }
@keyframes mqw-twinkle { 0%, 100% { opacity: 0.2; transform: scale(0.8); } 50% { opacity: 0.95; transform: scale(1.35); } }
@keyframes mqw-rise { from { opacity: 0; transform: translateY(18px) scale(0.96); } }
@keyframes mqw-roll { from { opacity: 0; transform: translateY(60%); } }
@keyframes mqw-pulse { 0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.5); } 70%, 100% { box-shadow: 0 0 0 10px rgba(245, 158, 11, 0); } }

@media (prefers-reduced-motion: reduce) {
  .mqw *, .mqw *::after { animation: none !important; }
}
</style>
