<template>
  <!-- The announcement itself. mode group: a celebration of everyone who passed (nobody else is named).
       mode result: one santri's verdict, festive when passed, warm and useful when not yet. -->
  <div class="mqa">
    <header class="mqa-stage" :class="{ 'is-wait': mode === 'result' && !passed }">
      <span v-for="s in STARS" :key="s.id" class="mqa-twinkle" :style="s.style" aria-hidden="true"></span>

      <component
        :is="festive ? 'button' : 'div'"
        class="mqa-medal"
        :type="festive ? 'button' : undefined"
        :aria-label="festive ? 'Taburkan bintang lagi' : undefined"
        :aria-hidden="festive ? undefined : 'true'"
        @click="festive && emit('cheer')"
      >
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle class="mqa-ring" cx="100" cy="100" r="95" />
          <g class="mqa-star">
            <rect x="42" y="42" width="116" height="116" rx="10" />
            <rect x="42" y="42" width="116" height="116" rx="10" transform="rotate(45 100 100)" />
          </g>
          <circle class="mqa-core" cx="100" cy="100" r="47" />
          <!-- trophy when passed (or the group page), a young shoot when not yet -->
          <g v-if="festive" class="mqa-icon">
            <path d="M82 76h36v15c0 11-8 20-18 20s-18-9-18-20Z" />
            <path d="M82 81H71c0 11 5 17 14 18M118 81h11c0 11-5 17-14 18" />
            <path d="M100 111v12M86 128h28" />
          </g>
          <g v-else class="mqa-icon">
            <path d="M100 128V96" />
            <path d="M100 104c0-14-10-22-26-22 0 15 10 23 26 22ZM100 96c0-14 10-23 26-23 0 15-10 24-26 23Z" />
            <path d="M80 128h40" />
          </g>
        </svg>
      </component>

      <template v-if="mode === 'group'">
        <h1>{{ list.length ? 'Alhamdulillah, selamat!' : 'Hasil munaqosyah' }}</h1>
        <p v-if="list.length" class="mqa-lead"><b>{{ list.length }}</b> santri TPQ Amanah lulus</p>
        <p class="mqa-event">{{ d.title }}</p>
      </template>
      <template v-else>
        <h1>{{ d.santri.name }}</h1>
        <p class="mqa-event">{{ d.title }}<template v-if="d.santri.no != null"> · No. peserta {{ d.santri.no }}</template></p>
      </template>
      <p v-if="meta" class="mqa-meta">{{ meta }}</p>
    </header>

    <!-- group: who passed -->
    <template v-if="mode === 'group'">
      <p v-if="!list.length" class="mqa-card">Belum ada santri yang lulus pada munaqosyah ini. Tetap semangat mengaji!</p>
      <ul v-else class="mqp-passed" aria-label="Santri yang lulus">
        <li v-for="(p, i) in list" :key="`${p.no}-${p.name}`" :style="{ animationDelay: `${0.35 + i * 0.12}s` }">
          <span class="mqa-no">
            <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="12" width="40" height="40" rx="5" /><rect x="12" y="12" width="40" height="40" rx="5" transform="rotate(45 32 32)" /></svg>
            <b>{{ p.no ?? '–' }}</b>
          </span>
          <span class="mqa-who">
            <strong>{{ p.name }}</strong>
            <small>{{ levelName(p.classId) }}<template v-if="dasar"> · menuju Marhalah</template></small>
          </span>
          <span class="mqa-badge">Lulus</span>
        </li>
      </ul>

      <section v-if="list.length" class="mqa-card mqa-pray">
        <h2>Barakallahu fiikum</h2>
        <p>Selamat kepada ananda dan Bapak/Ibu wali. Terima kasih untuk setiap latihan, doa, dan pendampingan di rumah. Semoga ilmunya berkah dan semakin cinta Al-Qur'an.</p>
      </section>

      <section class="mqa-card">
        <h2>Untuk semua santri</h2>
        <figure>
          <blockquote lang="ar" dir="rtl">خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ</blockquote>
          <figcaption>“Sebaik-baik kalian adalah yang mempelajari Al-Qur'an dan mengajarkannya.” <small>HR. Bukhari</small></figcaption>
        </figure>
        <p>Bagi yang belum lulus, jangan berkecil hati. Setiap bacaan yang terus diperbaiki adalah kemajuan. InsyaAllah ada kesempatan berikutnya.</p>
      </section>
      <p class="mqa-note">Hasil lengkap setiap santri dikirim ke wali masing-masing.</p>
    </template>

    <!-- result: the verdict -->
    <template v-else>
      <section class="mqp-result" :class="passed ? 'is-pass' : 'is-wait'">
        <strong>{{ passed ? 'LULUS' : 'Belum lulus' }}</strong>
        <p v-if="passed">Alhamdulillah, ananda dinyatakan lulus munaqosyah dan insyaAllah naik ke Marhalah. Barakallahu fiik!</p>
        <p v-else>Ananda belum lulus kali ini. InsyaAllah bisa mengikuti munaqosyah berikutnya. Tetap semangat belajar!</p>
        <span class="mqa-score">{{ decider.label }} <b>{{ d.result.values[decider.id] }}</b> · lulus bila ≥ {{ d.result.passMin }}</span>
      </section>

      <section v-if="best || practice" class="mqa-card mqa-next">
        <h2>{{ passed ? 'Pertahankan' : 'Bekal untuk kesempatan berikutnya' }}</h2>
        <dl>
          <div v-if="best" class="is-good">
            <dt>Sudah bagus</dt>
            <dd>{{ best.label }} <b>{{ best.value }}/{{ best.max }}</b></dd>
          </div>
          <div v-if="practice" class="is-train">
            <dt>{{ passed ? 'Bisa ditingkatkan' : 'Yuk dilatih lagi' }}</dt>
            <dd>{{ practice.label }} <b>{{ practice.value }}/{{ practice.max }}</b></dd>
          </div>
        </dl>
      </section>

      <section class="mqa-card">
        <figure v-if="passed">
          <blockquote lang="ar" dir="rtl">خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ</blockquote>
          <figcaption>“Sebaik-baik kalian adalah yang mempelajari Al-Qur'an dan mengajarkannya.” <small>HR. Bukhari</small></figcaption>
        </figure>
        <figure v-else>
          <blockquote lang="ar" dir="rtl">فَإِنَّ مَعَ الْعُسْرِ يُسْرًا</blockquote>
          <figcaption>“Maka sesungguhnya bersama kesulitan ada kemudahan.” <small>QS. Al-Insyirah: 5</small></figcaption>
        </figure>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { partValue, testDaysLabel } from '@/utils/munaqosyah'

const props = defineProps({
  d: { type: Object, required: true }, // published public data (group or one santri)
  mode: { type: String, default: 'group' }, // group | result
})
const emit = defineEmits(['cheer'])

const STARS = [
  [7, 12, 3, 0], [88, 8, 2, 1.3], [15, 46, 2, 2.1], [92, 38, 3, 0.6], [24, 6, 2, 1.8],
  [76, 22, 2, 2.6], [4, 74, 3, 0.9], [95, 68, 2, 2.3], [64, 4, 2, 1.1],
].map(([x, y, size, delay], id) => ({ id, style: { left: `${x}%`, top: `${y}%`, width: `${size}px`, height: `${size}px`, animationDelay: `${delay}s` } }))

const list = computed(() => props.d.passed || [])
const passed = computed(() => !!props.d.result?.passed)
const festive = computed(() => (props.mode === 'group' ? list.value.length > 0 : passed.value))
const dasar = computed(() => String(props.d.levelLabel || '').startsWith('Dasar'))
const meta = computed(() => [testDaysLabel(props.d.testFrom, props.d.testTo), props.d.place, props.d.organizer].filter(Boolean).join(' · '))
const decider = computed(() => props.d.template.forms.find((f) => f.id === props.d.template.pass.formId))

// strongest memorisation / prayer form (only when it really is good), and the weakest part of the deciding form
const best = computed(() => {
  if (props.mode !== 'result') return null
  const forms = props.d.template.forms
    .filter((f) => !f.decides)
    .map((f) => ({ label: f.label, value: props.d.result.values[f.id], max: f.max }))
    .filter((f) => f.value != null && f.value / f.max >= 0.8)
  return forms.sort((a, b) => b.value / b.max - a.value / a.max)[0] || null
})
const practice = computed(() => {
  if (props.mode !== 'result') return null
  const form = decider.value
  const parts = form.parts
    .map((p) => ({ label: p.label, value: partValue(p, props.d.entries?.[form.id]?.parts?.[p.id]), max: p.max }))
    .filter((p) => p.value / p.max < 0.8)
  return parts.sort((a, b) => a.value / a.max - b.value / b.max)[0] || null
})

function levelName(id) {
  if (!id) return ''
  return /^\d+$/.test(String(id)) ? `Jilid ${id}` : String(id).charAt(0).toUpperCase() + String(id).slice(1)
}
</script>

<style scoped>
.mqa { display: grid; gap: 14px; }

.mqa-stage {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 6px;
  overflow: hidden;
  padding: 22px 18px 24px;
  border-radius: 26px;
  background-color: #053d2c;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='%23fcd34d' stroke-opacity='.11'%3E%3Cpath d='M22 22h28v28H22zM36 16.2 55.8 36 36 55.8 16.2 36zM0 36h16.2M55.8 36H72M36 0v16.2M36 55.8V72'/%3E%3C/svg%3E"),
    radial-gradient(110% 80% at 50% 0%, #12805a 0%, #0a5c40 42%, #053d2c 100%);
  color: #fff;
  text-align: center;
  box-shadow: 0 20px 40px -24px rgba(5, 61, 44, 0.8);
}
.mqa-stage.is-wait {
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='%23fde68a' stroke-opacity='.07'%3E%3Cpath d='M22 22h28v28H22zM36 16.2 55.8 36 36 55.8 16.2 36zM0 36h16.2M55.8 36H72M36 0v16.2M36 55.8V72'/%3E%3C/svg%3E"),
    radial-gradient(110% 80% at 50% 0%, #0f6a4a 0%, #053d2c 70%);
}
.mqa-twinkle { position: absolute; border-radius: 50%; background: #fde68a; opacity: 0.4; animation: mqa-twinkle 3.2s ease-in-out infinite; pointer-events: none; }

.mqa-medal { width: min(150px, 40vw); padding: 0; border: 0; border-radius: 50%; background: none; animation: mqa-pop 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; }
button.mqa-medal { cursor: pointer; }
button.mqa-medal:active svg { transform: scale(0.94); }
.mqa-medal:focus-visible { outline: 3px solid #fde68a; outline-offset: 4px; }
.mqa-medal svg { display: block; width: 100%; overflow: visible; fill: none; stroke-linejoin: round; stroke-linecap: round; transition: transform 0.15s ease-out; }
.mqa-ring { stroke: rgba(252, 211, 77, 0.55); stroke-width: 2.5; stroke-dasharray: 1 13; transform-origin: 100px 100px; animation: mqa-turn 36s linear infinite reverse; }
.mqa-star { transform-origin: 100px 100px; animation: mqa-turn 48s linear infinite; }
.mqa-star rect { fill: #f59e0b; stroke: #fde68a; stroke-width: 2; }
.mqa-core { fill: #fde68a; stroke: #fff7d6; stroke-width: 3; }
.mqa-icon path { stroke: #7c3a0d; stroke-width: 5; }
.is-wait .mqa-star rect { fill: rgba(252, 211, 77, 0.14); stroke: rgba(252, 211, 77, 0.8); }
.is-wait .mqa-core { fill: #e3f1ea; stroke: #fcd34d; }
.is-wait .mqa-icon path { stroke: #0a5c40; }

.mqa-stage h1 { margin: 10px 0 0; font-size: clamp(1.55rem, 7vw, 2.1rem); font-weight: 700; line-height: 1.2; text-wrap: balance; overflow-wrap: anywhere; animation: mqa-rise 0.7s 0.1s cubic-bezier(0.16, 1, 0.3, 1) both; }
.mqa-lead { margin: 0; color: #fde68a; font-size: 1.1rem; font-weight: 700; animation: mqa-rise 0.7s 0.18s cubic-bezier(0.16, 1, 0.3, 1) both; }
.mqa-lead b { font-size: 1.5rem; font-variant-numeric: tabular-nums; }
.mqa-event { margin: 2px 0 0; color: #fff; font-weight: 700; font-size: 0.95rem; }
.mqa-meta { margin: 0; max-width: 36ch; color: #cfe8dc; font-size: 0.84rem; line-height: 1.5; }

.mqp-passed { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.mqp-passed li {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 76px;
  padding: 12px;
  border: 1.5px solid #f4c95d;
  border-radius: 18px;
  background: linear-gradient(135deg, #fffaeb 0%, #ffffff 60%);
  box-shadow: 0 10px 22px -16px rgba(180, 83, 9, 0.7);
  animation: mqa-rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.mqa-no { position: relative; display: grid; place-items: center; width: 56px; height: 56px; flex: none; }
.mqa-no svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: #0a5c40; }
.mqa-no b { position: relative; color: #fff; font-size: 0.95rem; font-variant-numeric: tabular-nums; }
.mqa-who { display: grid; gap: 2px; flex: 1; min-width: 0; }
.mqa-who strong { color: #053d2c; font-size: 1.02rem; line-height: 1.3; overflow-wrap: anywhere; }
.mqa-who small { color: #475a50; font-size: 0.8rem; }
.mqa-badge { flex: none; padding: 4px 10px; border-radius: 999px; background: #fcd34d; color: #5a2a06; font-size: 0.76rem; font-weight: 700; }

.mqa-card { margin: 0; padding: 18px 16px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 20px; background: #fff; color: #0b3b2a; text-align: center; line-height: 1.6; }
.mqa-card h2 { margin: 0 0 8px; font-size: 1.1rem; font-weight: 700; }
.mqa-card p { margin: 0 auto; max-width: 44ch; color: #475a50; font-size: 0.92rem; }
.mqa-card figure { margin: 0; }
.mqa-card figure + p { margin-top: 12px; }
.mqa-card blockquote { margin: 0; color: #0a5c40; font-family: Amiri, serif; font-size: 1.75rem; line-height: 2; }
.mqa-card figcaption { margin: 4px auto 0; max-width: 40ch; font-size: 0.9rem; font-weight: 700; }
.mqa-card figcaption small { display: block; margin-top: 2px; color: #5b6b62; font-size: 0.76rem; font-weight: 400; }
.mqa-pray { border-color: #f4c95d; background: #fffaeb; }
.mqa-note { margin: 0; color: #5b6b62; font-size: 0.84rem; text-align: center; }

.mqp-result { display: grid; justify-items: center; gap: 8px; padding: 22px 16px; border-radius: 22px; text-align: center; animation: mqa-rise 0.7s 0.25s cubic-bezier(0.16, 1, 0.3, 1) both; }
.mqp-result strong { font-size: 2.3rem; line-height: 1.1; letter-spacing: 0.02em; }
.mqp-result p { margin: 0; max-width: 36ch; line-height: 1.6; }
.mqp-result.is-pass { border: 2px solid #f4c95d; background: #fffaeb; color: #0a5c40; }
.mqp-result.is-wait { background: #fef3c7; color: #7c3a0d; }
.mqa-score { font-size: 0.84rem; font-weight: 700; }
.mqa-score b { font-size: 1.15rem; font-variant-numeric: tabular-nums; }

.mqa-next { text-align: left; }
.mqa-next h2 { text-align: center; }
.mqa-next dl { display: grid; gap: 8px; margin: 0; }
.mqa-next dl div { padding: 10px 14px; border-radius: 14px; }
.mqa-next dt { font-size: 0.78rem; font-weight: 700; }
.mqa-next dd { display: flex; justify-content: space-between; gap: 10px; margin: 2px 0 0; font-weight: 700; }
.mqa-next b { font-variant-numeric: tabular-nums; }
.is-good { background: #e3f1ea; color: #0a5c40; }
.is-train { background: #fef3c7; color: #7c3a0d; }

@keyframes mqa-turn { to { transform: rotate(360deg); } }
@keyframes mqa-twinkle { 0%, 100% { opacity: 0.2; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.4); } }
@keyframes mqa-pop { from { opacity: 0; transform: scale(0.5) rotate(-25deg); } }
@keyframes mqa-rise { from { opacity: 0; transform: translateY(18px); } }

@media (prefers-reduced-motion: reduce) {
  .mqa *, .mqa { animation: none !important; transition: none !important; }
}
</style>
