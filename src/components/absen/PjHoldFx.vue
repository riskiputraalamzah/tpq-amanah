<template>
  <!-- PJ Absen, the moment of holding (composables/usePjFx.js): the TPQ logo's open book, its rays lighting one by one
       while the ring fills; then a gold flash and the PJ seal. The stage sits above the finger. -->
  <Teleport to="body">
    <div
      v-if="fx.state.phase !== 'idle'"
      ref="root"
      class="pjfx"
      :class="[`is-${fx.state.phase}`, { 'is-open': dismissable }]"
      :style="{ opacity: veil }"
      @pointerdown="tapStarted = true"
      @click="tapToClose"
    >
      <p class="pjfx-bismillah" :class="{ 'is-gone': celebrating }" :style="{ opacity: celebrating ? 0 : clamp(p / 0.3) }" lang="ar" aria-hidden="true">
        بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
      </p>
      <div ref="stage" class="pjfx-stage" :class="{ 'is-shake': shaking }" aria-hidden="true">
        <svg viewBox="0 0 300 300">
          <defs>
            <radialGradient id="pjfx-glow">
              <stop offset="0" stop-color="#fff6dc" stop-opacity=".95" />
              <stop offset=".45" stop-color="#f4c95d" stop-opacity=".38" />
              <stop offset="1" stop-color="#f4c95d" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="pjfx-ray" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stop-color="#fff6dc" />
              <stop offset="1" stop-color="#f4c95d" />
            </linearGradient>
            <linearGradient id="pjfx-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#fff6dc" />
              <stop offset="1" stop-color="#e9a73a" />
            </linearGradient>
          </defs>
          <circle cx="150" cy="170" :r="80 + 55 * p" fill="url(#pjfx-glow)" :opacity="celebrating ? 0.6 : p" />
          <circle cx="150" cy="150" r="134" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="9" />
          <circle
            cx="150"
            cy="150"
            r="134"
            fill="none"
            :stroke="fx.state.phase === 'fail' ? '#ff8a7a' : 'url(#pjfx-arc)'"
            stroke-width="9"
            stroke-linecap="round"
            transform="rotate(-90 150 150)"
            :stroke-dasharray="RING"
            :stroke-dashoffset="RING * (1 - p)"
          />
          <circle v-if="fx.state.phase === 'holding' || fx.state.phase === 'back'" :cx="head.x" :cy="head.y" r="9" fill="#fff6dc" />
          <circle v-else-if="fx.state.phase === 'waiting'" class="pjfx-orbit" cx="150" cy="16" r="9" fill="#fff6dc" />
          <g class="pjfx-art" :class="{ 'is-gone': fx.state.phase === 'sealed' }">
            <polygon
              v-for="(ray, i) in RAYS"
              :key="i"
              class="pjfx-ray"
              :points="ray.points"
              fill="url(#pjfx-ray)"
              :style="{ opacity: 0.08 + 0.92 * lit(ray), transform: `scale(${reduced ? 1 : 0.72 + 0.28 * lit(ray)})` }"
            />
            <g class="pjfx-book" :style="{ transform: `scaleX(${open}) scale(${0.9 + 0.1 * p})` }">
              <path d="M150 226C128 207 99 205 74 215V222C100 214 127 217 150 236C173 217 200 214 226 222V215C201 205 172 207 150 226Z" fill="#f4c95d" />
              <path d="M148 180C130 164 103 161 80 170V211C104 202 130 205 148 221Z" fill="#fff9ea" />
              <path d="M152 180C170 164 197 161 220 170V211C196 202 170 205 152 221Z" fill="#fff9ea" />
              <g stroke="#0a5c40" stroke-width="2.4" stroke-linecap="round" fill="none" :opacity="clamp((p - 0.25) / 0.5)">
                <path d="M92 177C108 173 124 175 138 183M92 187C108 183 124 185 138 193M92 197C108 193 124 195 138 203" />
                <path d="M208 177C192 173 176 175 162 183M208 187C192 183 176 185 162 193M208 197C192 193 176 195 162 203" />
              </g>
            </g>
          </g>
          <path v-if="fx.state.phase === 'sealed' && !fx.state.seal" class="pjfx-tick" d="M98 148l36 36 70-76" />
        </svg>
        <template v-if="celebrating">
          <span class="pjfx-wave"></span>
          <span class="pjfx-wave is-two"></span>
        </template>
        <div v-if="fx.state.phase === 'sealed' && fx.state.seal" class="pjfx-seal">
          <svg viewBox="0 0 220 220">
            <circle cx="110" cy="110" r="106" fill="#fff6dc" />
            <circle cx="110" cy="110" r="106" fill="none" stroke="#b9801f" stroke-width="6" />
            <circle cx="110" cy="110" r="96" fill="none" stroke="#b9801f" stroke-width="2" stroke-dasharray="3 5" />
            <circle cx="110" cy="110" r="68" fill="#0a5c40" stroke="#b9801f" stroke-width="3" />
            <path id="pjfx-top" d="M28 110a82 82 0 01164 0" fill="none" />
            <path id="pjfx-bottom" d="M22 110a88 88 0 00176 0" fill="none" />
            <text font-size="14.5" font-weight="800" letter-spacing="2.2" fill="#053d2c">
              <textPath href="#pjfx-top" startOffset="50%" text-anchor="middle">PENANGGUNG JAWAB</textPath>
            </text>
            <text font-size="13.5" font-weight="800" letter-spacing="3" fill="#053d2c">
              <textPath href="#pjfx-bottom" startOffset="50%" text-anchor="middle">★ TPQ AMANAH ★</textPath>
            </text>
            <text x="110" y="104" text-anchor="middle" font-size="46" font-weight="800" fill="#fff6dc">PJ</text>
            <text x="110" y="128" text-anchor="middle" font-size="16" font-weight="800" fill="#f4c95d">SESI {{ fx.state.slotLabel.toUpperCase() }}</text>
            <text x="110" y="148" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">{{ fx.state.time }}</text>
          </svg>
        </div>
      </div>
      <p :key="fx.state.headline" class="pjfx-headline">{{ fx.state.headline }}</p>
      <p class="pjfx-detail">{{ fx.state.detail }}</p>
      <div v-if="celebrating" class="pjfx-flash" aria-hidden="true"></div>
      <canvas ref="canvas" class="pjfx-sparks" aria-hidden="true"></canvas>
      <span v-if="dismissable" class="pjfx-skip" aria-hidden="true">Ketuk untuk menutup</span>
    </div>
    <div v-if="fx.state.early" class="pjfx-hint">Tahan sampai penuh ya 🙂</div>
    <!-- read aloud once per step, not on every frame -->
    <p class="pjfx-sr" role="status">{{ fx.state.phase === 'holding' ? '' : [fx.state.headline, fx.state.detail].filter(Boolean).join('. ') }}</p>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePjFx } from '@/composables/usePjFx'

const fx = usePjFx()
const RING = 842

// the sunburst of the TPQ logo: eleven rays, lit from the middle outwards
const RAYS = Array.from({ length: 11 }, (_, i) => {
  const angle = ((-170 + i * 16) * Math.PI) / 180
  const length = i % 2 ? 100 : 122
  const pt = (r, a) => `${(150 + r * Math.cos(a)).toFixed(1)},${(178 + r * Math.sin(a)).toFixed(1)}`
  return { points: `${pt(48, angle - 0.088)} ${pt(length, angle)} ${pt(48, angle + 0.088)}`, at: 0.1 + Math.abs(i - 5) * 0.14 }
})

// Only a tap that STARTS on the effect closes it. The finger that did the hold is often still down when the server
// answers; lifting it would otherwise count as a tap and end the celebration before it is seen.
let tapStarted = false
const tapToClose = () => {
  if (tapStarted) fx.dismiss()
  tapStarted = false
}

const root = ref(null)
const stage = ref(null)
const canvas = ref(null)
const shaking = ref(false)
const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const p = computed(() => fx.state.progress)
const celebrating = computed(() => fx.state.phase === 'win' || fx.state.phase === 'sealed')
const dismissable = computed(() => celebrating.value || fx.state.phase === 'fail')
// the screen darkens with the first part of the hold, and clears with it
const veil = computed(() => (fx.state.phase === 'holding' || fx.state.phase === 'back' ? clamp(p.value / 0.12) : 1))
const open = computed(() => (reduced ? 1 : 0.3 + 0.7 * clamp(p.value / 0.35)))
const lit = (ray) => clamp((p.value - ray.at) / 0.16)
const head = computed(() => {
  const a = ((-90 + 360 * p.value) * Math.PI) / 180
  return { x: 150 + 134 * Math.cos(a), y: 150 + 134 * Math.sin(a) }
})

/* ---------------------------------------------------------------- sparks */
let parts = []
let raf = 0
let last = 0
let ctx = null
let timers = []

function sizeCanvas() {
  const el = canvas.value
  if (!el) return
  const d = Math.min(window.devicePixelRatio || 1, 2)
  el.width = el.clientWidth * d
  el.height = el.clientHeight * d
  ctx = el.getContext('2d')
  ctx.setTransform(d, 0, 0, d, 0, 0)
}
function centre() {
  const s = stage.value?.getBoundingClientRect()
  return s ? { x: s.left + s.width / 2, y: s.top + s.height / 2, r: (s.width * 134) / 300 } : null
}
function add(particle) {
  if (reduced || parts.length >= 220) return
  parts.push(particle)
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(sparkle)
  }
}
function trail(progress) {
  const c = centre()
  if (!c) return
  const a = ((-90 + 360 * progress) * Math.PI) / 180
  for (let i = 0; i < 2; i++) {
    add({ x: c.x + c.r * Math.cos(a), y: c.y + c.r * Math.sin(a), vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, g: 30, life: 0.5 + Math.random() * 0.3, age: 0, s: 2 + Math.random() * 3, c: '#ffe9ad', spin: 0 })
  }
  if (Math.random() < progress * 0.7) {
    add({ x: c.x + (Math.random() - 0.5) * c.r * 1.5, y: c.y + c.r * 0.45, vx: (Math.random() - 0.5) * 14, vy: -40 - Math.random() * 90, g: 0, life: 0.9 + Math.random() * 0.6, age: 0, s: 1.5 + Math.random() * 3, c: '#fff6dc', spin: 0 })
  }
}
function burst(count, speed, gravity) {
  const c = centre()
  if (!c) return
  const colors = ['#f4c95d', '#fff6dc', '#7ee0b0', '#e9a73a', '#ffffff']
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const v = speed * (0.35 + Math.random() * 0.75)
    add({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: gravity, life: 1.1 + Math.random() * 0.9, age: 0, s: 3 + Math.random() * 6, c: colors[i % colors.length], spin: (Math.random() - 0.5) * 9, star: i % 3 === 0 })
  }
}
function sparkle(t) {
  const dt = Math.min(0.05, (t - last) / 1000)
  last = t
  const el = canvas.value
  if (!el || !ctx) {
    raf = 0
    return
  }
  ctx.clearRect(0, 0, el.clientWidth, el.clientHeight)
  parts = parts.filter((q) => (q.age += dt) < q.life)
  for (const q of parts) {
    q.vx *= 0.985
    q.vy = q.vy * 0.985 + q.g * dt
    q.x += q.vx * dt
    q.y += q.vy * dt
    ctx.save()
    ctx.translate(q.x, q.y)
    ctx.rotate(q.spin * q.age)
    ctx.globalAlpha = clamp(1 - q.age / q.life)
    ctx.fillStyle = q.c
    ctx.beginPath()
    const points = q.star ? 16 : 4
    for (let i = 0; i < points; i++) {
      const r = i % 2 ? q.s * (q.star ? 0.6 : 0.34) : q.s
      const an = ((Math.PI * 2) / points) * i
      ctx[i ? 'lineTo' : 'moveTo'](r * Math.cos(an), r * Math.sin(an))
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  raf = parts.length ? requestAnimationFrame(sparkle) : 0
}
function clearSparks() {
  cancelAnimationFrame(raf)
  raf = 0
  parts = []
  timers.forEach(clearTimeout)
  timers = []
  shaking.value = false
}
const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* some browsers refuse: fine */
  }
}

watch(
  () => fx.state.phase,
  async (phase, before) => {
    if (phase === 'waiting' || phase === 'idle') tapStarted = false
    if (phase === 'idle') return clearSparks()
    await nextTick()
    if (before === 'idle' || !ctx) sizeCanvas()
    if (phase === 'win') {
      sizeCanvas()
      burst(fx.state.seal ? 90 : 70, 330, 260)
      buzz([40, 40, 90])
    } else if (phase === 'sealed' && fx.state.seal) {
      // the seal lands: a thud and a second shower
      timers.push(
        setTimeout(() => {
          shaking.value = true
          buzz(70)
          burst(36, 220, 380)
        }, reduced ? 0 : 290),
      )
    } else if (phase === 'fail') {
      shaking.value = true
      buzz([60, 60, 60])
    }
  },
)
watch(p, (value) => {
  if (fx.state.phase === 'holding') trail(value)
})

const onKey = (e) => {
  if (e.key === 'Escape') fx.dismiss()
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', sizeCanvas)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', sizeCanvas)
  clearSparks()
  fx.close() // leaving the page never leaves the screen covered
})
</script>

<style scoped>
.pjfx {
  position: fixed;
  inset: 0;
  /* above the page's sheets (9990-9995), below the confirmation dialog and the toasts (test/layers.test.js) */
  z-index: 10000;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: calc(env(safe-area-inset-top, 0px) + 6vh);
  overflow: hidden;
  background: radial-gradient(120% 80% at 50% 34%, #0d6b4b 0%, #053d2c 45%, #021f16 100%);
  color: #fff;
  /* while holding, the touches stay with the button underneath */
  pointer-events: none;
}
.pjfx.is-open {
  pointer-events: auto;
  cursor: pointer;
}
.pjfx-sparks {
  position: absolute;
  inset: 0;
  z-index: 4;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.pjfx-bismillah {
  height: 2.4em;
  margin: 0 0 4px;
  font-family: Amiri, 'Traditional Arabic', serif;
  font-size: clamp(1.45rem, 6.4vw, 1.9rem);
  font-weight: 700;
  color: #fff6dc;
  direction: rtl;
  text-shadow: 0 0 18px rgba(244, 201, 93, 0.55);
}
.pjfx-bismillah.is-gone {
  visibility: hidden;
}
.pjfx-stage {
  position: relative;
  width: min(82vw, 44vh, 340px);
  aspect-ratio: 1;
}
.pjfx-stage > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.pjfx-ray {
  transform-origin: 150px 178px;
}
.pjfx-book {
  transform-origin: 150px 200px;
}
.pjfx-art {
  transition: opacity 200ms;
}
.pjfx-art.is-gone {
  opacity: 0;
}
.pjfx-orbit {
  transform-origin: 150px 150px;
  animation: pjfx-orbit 700ms linear infinite;
}
.pjfx-tick {
  fill: none;
  stroke: #fff6dc;
  stroke-width: 14;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 170;
  animation: pjfx-draw 420ms ease-out both;
}
.pjfx-headline {
  min-height: 1.4em;
  margin: 18px 16px 0;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.3;
  text-align: center;
  text-wrap: balance;
  animation: pjfx-pop 340ms cubic-bezier(0.2, 1.6, 0.4, 1);
}
.pjfx-detail {
  max-width: 30rem;
  min-height: 3em;
  margin: 6px 24px 0;
  font-size: 0.95rem;
  line-height: 1.5;
  text-align: center;
  color: rgba(255, 255, 255, 0.84);
}
.pjfx-seal {
  position: absolute;
  inset: 8%;
  z-index: 3;
  animation: pjfx-stamp 460ms cubic-bezier(0.55, 0.02, 0.25, 1.35) both;
}
.pjfx-seal svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 14px 18px rgba(0, 0, 0, 0.45));
}
.pjfx-stage.is-shake {
  animation: pjfx-shake 300ms ease-out;
}
.pjfx-wave {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 80%;
  aspect-ratio: 1;
  border: 3px solid #f4c95d;
  border-radius: 50%;
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.3);
  animation: pjfx-wave 760ms ease-out forwards;
}
.pjfx-wave.is-two {
  animation-delay: 130ms;
}
.pjfx-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 34%, rgba(255, 246, 220, 0.95), rgba(244, 201, 93, 0.35) 35%, transparent 70%);
  opacity: 0;
  pointer-events: none;
  animation: pjfx-flash 620ms ease-out;
}
.pjfx-skip {
  position: absolute;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 22px);
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.62);
}
.pjfx-hint {
  position: fixed;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 96px);
  z-index: 10000;
  transform: translateX(-50%);
  padding: 12px 18px;
  border-radius: 99px;
  background: #021f16;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
  animation: pjfx-up 200ms ease-out;
}
.pjfx-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
@keyframes pjfx-orbit {
  to {
    transform: rotate(360deg);
  }
}
@keyframes pjfx-draw {
  from {
    stroke-dashoffset: 170;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes pjfx-pop {
  from {
    opacity: 0.2;
    transform: scale(0.8);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes pjfx-stamp {
  0% {
    opacity: 0;
    transform: scale(2.8) rotate(-34deg);
  }
  55% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-8deg);
  }
}
@keyframes pjfx-shake {
  20% {
    transform: translate(-5px, 4px);
  }
  40% {
    transform: translate(5px, -3px);
  }
  60% {
    transform: translate(-3px, -2px);
  }
  80% {
    transform: translate(2px, 2px);
  }
}
@keyframes pjfx-wave {
  0% {
    opacity: 0.95;
    transform: translate(-50%, -50%) scale(0.35);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(2.3);
  }
}
@keyframes pjfx-flash {
  0% {
    opacity: 0;
  }
  18% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
@keyframes pjfx-up {
  from {
    opacity: 0;
    transform: translate(-50%, 16px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .pjfx-headline,
  .pjfx-orbit,
  .pjfx-tick,
  .pjfx-stage.is-shake,
  .pjfx-hint {
    animation: none;
  }
  .pjfx-wave,
  .pjfx-flash {
    display: none;
  }
  .pjfx-seal {
    animation: none;
    transform: rotate(-8deg);
  }
}
</style>
