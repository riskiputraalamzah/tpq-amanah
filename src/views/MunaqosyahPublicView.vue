<template>
  <div class="mqp" :class="{ 'is-waiting': waiting }">
    <header class="mqp-top">
      <router-link to="/" class="mqp-brand">
        <img :src="logoUrl" alt="" width="36" height="36" />
        <span>TPQ Amanah</span>
      </router-link>
    </header>

    <main class="mqp-main">
      <p v-if="preview" class="mqp-preview" role="status">PRATINJAU · belum terlihat wali</p>
      <PageSkeleton v-if="loading" :rows="4" label="Memuat hasil munaqosyah" />
      <section v-else-if="error" class="mqp-card mqp-empty" role="alert">
        <h1>Link tidak ditemukan</h1>
        <p>{{ error }}</p>
      </section>

      <template v-else-if="d">
        <!-- before the announcement -->
        <MunaqosyahCountdown
          v-if="waiting"
          :heading="mode === 'result' ? d.santri.name : d.title"
          :sub="waitSub"
          :meta="waitMeta"
          :target="d.scheduledPublishAt || ''"
          :offset="clockOffset"
          @due="load"
        />
        <MunaqosyahBurst v-if="celebrate" />

        <section v-if="!waiting" class="mqp-hero">
          <span class="mqp-kicker">Hasil Munaqosyah<template v-if="d.levelLabel"> · {{ d.levelLabel }}</template></span>
          <h1 v-if="mode === 'result'">{{ d.santri.name }}</h1>
          <h1 v-else>{{ d.title }}</h1>
          <p>
            <template v-if="mode === 'result'">{{ d.title }}<template v-if="d.santri.no != null"> · No. peserta {{ d.santri.no }}</template><br /></template>
            <template v-if="days">{{ days }}</template><template v-if="d.place"> · {{ d.place }}</template>
          </p>
          <p v-if="d.organizer" class="mqp-org">{{ d.organizer }}</p>
        </section>

        <!-- group link: only who passed -->
        <template v-if="!waiting && mode === 'group'">
          <section class="mqp-card">
            <h2>Selamat kepada santri yang lulus 🎉</h2>
            <p v-if="!d.passed.length" class="mqp-muted">Belum ada santri yang lulus pada munaqosyah ini.</p>
            <ul class="mqp-passed">
              <li v-for="p in d.passed" :key="`${p.no}-${p.name}`">
                <span class="mqp-no">{{ p.no ?? '–' }}</span>
                <span><strong>{{ p.name }}</strong><small>{{ levelName(p.classId) }}</small></span>
              </li>
            </ul>
          </section>
          <p class="mqp-note">Hasil lengkap setiap santri dikirim ke wali masing-masing.</p>
        </template>

        <!-- private link: the whole sheet -->
        <template v-else-if="!waiting">
          <section class="mqp-result" :class="d.result.passed ? 'is-pass' : 'is-wait'">
            <span class="mqp-big" aria-hidden="true">{{ d.result.passed ? '🎉' : '🤲' }}</span>
            <strong>{{ d.result.passed ? 'LULUS' : 'Belum lulus' }}</strong>
            <p v-if="d.result.passed">Alhamdulillah, ananda dinyatakan lulus munaqosyah dan insyaAllah naik ke Marhalah.</p>
            <p v-else>Ananda belum lulus kali ini. InsyaAllah bisa mengikuti munaqosyah berikutnya. Tetap semangat belajar!</p>
            <span class="mqp-rule">{{ decider.label }} {{ d.result.values[decider.id] }} · lulus bila ≥ {{ d.result.passMin }}</span>
          </section>

          <router-link v-if="!preview" :to="`/munaqosyah/hasil/${token}/cetak`" class="mqp-pdf">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            Unduh Hasil Munaqosyah (PDF)
          </router-link>

          <section class="mqp-tiles" aria-label="Ringkasan nilai">
            <div v-for="t in tiles" :key="t.label" class="mqp-tile">
              <strong>{{ t.value ?? '–' }}</strong>
              <span>{{ t.label }}<small> / {{ t.max }}</small></span>
            </div>
          </section>

          <section v-for="f in d.template.forms" :key="f.id" class="mqp-card mqp-form">
            <header>
              <h2>{{ f.label }}</h2>
              <span class="mqp-val">{{ d.result.values[f.id] ?? '–' }}<small>/{{ f.max }}</small></span>
            </header>
            <p class="mqp-muted">{{ f.code }}<template v-if="f.decides"> · penentu kelulusan</template></p>
            <div v-for="part in f.parts" :key="part.id" class="mqp-part">
              <div class="mqp-part-head">
                <strong>{{ part.label }}</strong>
                <span>{{ partValue(part, d.entries[f.id]?.parts?.[part.id]) }}<small>/{{ part.max }}</small></span>
              </div>
              <p class="mqp-counts">
                <template v-if="part.mode === 'jk'">Salah Jali {{ c(f, part, 'j') }} (×3) · Salah Khofi {{ c(f, part, 'k') }}</template>
                <template v-else-if="part.mode === 'k'">Salah {{ c(f, part, 'k') }}</template>
                <template v-else>{{ itemLine(f, part) }}</template>
              </p>
              <p v-if="d.entries[f.id]?.notes?.[part.id]" class="mqp-ket">Ket: {{ d.entries[f.id].notes[part.id] }}</p>
            </div>
            <p v-if="d.entries[f.id]?.munaqis" class="mqp-muted">Munaqis: {{ d.entries[f.id].munaqis }}</p>
          </section>
          <p class="mqp-note">Jali = kesalahan yang jelas (dikurangi 3), Khofi = kesalahan samar (dikurangi 1).</p>
        </template>

        <MunaqosyahSocial v-if="d.published && !preview" :kind="mode === 'result' ? 's' : 'k'" :token="token" />
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import MunaqosyahSocial from '@/components/munaqosyah/MunaqosyahSocial.vue'
import MunaqosyahCountdown from '@/components/munaqosyah/MunaqosyahCountdown.vue'
import MunaqosyahBurst from '@/components/munaqosyah/MunaqosyahBurst.vue'
import { partValue, testDaysLabel } from '@/utils/munaqosyah'

const props = defineProps({
  token: { type: String, default: '' },
  // staff preview before the announcement: { activityId, santriId } (santriId null = the group page)
  preview: { type: Object, default: null },
  mode: { type: String, default: 'group' }, // group | result
})

const logoUrl = new URL('@/assets/logo-sm.png', import.meta.url).href
const loading = ref(true)
const error = ref('')
const d = ref(null)

const days = computed(() => testDaysLabel(d.value?.testFrom, d.value?.testTo))
const waiting = computed(() => !!d.value && !d.value.published)
const waitSub = computed(() => {
  const level = d.value?.levelLabel ? ` · ${d.value.levelLabel}` : ''
  return props.mode === 'result' ? `${d.value?.title}${d.value?.santri?.no != null ? ` · No. peserta ${d.value.santri.no}` : ''}` : `Hasil Munaqosyah${level}`
})
const waitMeta = computed(() => [days.value, d.value?.place, d.value?.organizer].filter(Boolean).join(' · '))
const clockOffset = ref(0) // server clock minus this phone's, so the countdown ends on time
const celebrate = ref(false)
const decider = computed(() => d.value.template.forms.find((f) => f.id === d.value.template.pass.formId))
const tiles = computed(() => {
  const forms = d.value.template.forms
  const sholat = forms.filter((f) => f.group === 'sholat')
  return [
    ...forms.filter((f) => f.group !== 'sholat').map((f) => ({ label: f.label.replace('Hafalan ', ''), value: d.value.result.values[f.id], max: f.max })),
    ...(sholat.length ? [{ label: 'Sholat', value: d.value.result.sholat, max: sholat.reduce((s, f) => s + f.max, 0) }] : []),
  ]
})

const c = (f, part, key) => d.value.entries[f.id]?.parts?.[part.id]?.[key] || 0
function itemLine(f, part) {
  const items = d.value.entries[f.id]?.parts?.[part.id]?.items || {}
  const wrong = part.items.map((label, i) => (items[i] ? `${label} (${items[i]})` : '')).filter(Boolean)
  return wrong.length ? `Salah: ${wrong.join(', ')}` : 'Tanpa salah'
}
function levelName(id) {
  if (!id) return ''
  return /^\d+$/.test(String(id)) ? `Jilid ${id}` : String(id).charAt(0).toUpperCase() + String(id).slice(1)
}

// a private page: keep it out of search engines
let robots = null

onMounted(async () => {
  robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)
  if (!props.preview) document.title = props.mode === 'result' ? 'Hasil Munaqosyah · TPQ Amanah' : 'Munaqosyah · TPQ Amanah'
  await load()
})

async function load() {
  try {
    const url = props.preview
      ? props.preview.santriId
        ? `/munaqosyah/${props.preview.activityId}/preview/s/${props.preview.santriId}`
        : `/munaqosyah/${props.preview.activityId}/preview`
      : `/munaqosyah/public/${props.mode === 'result' ? 's' : 'k'}/${props.token}`
    const { data } = await api.get(url, { cache: false })
    const wasWaiting = waiting.value
    if (data.now) clockOffset.value = new Date(data.now).getTime() - Date.now()
    d.value = data
    error.value = ''
    // the results arrived while the page was open: celebrate, but never over a "belum lulus"
    if (wasWaiting && data.published && (props.mode === 'group' ? data.passed?.length : data.result?.passed)) celebrate.value = true
  } catch (err) {
    // a failed retry keeps the waiting page; the next try follows
    if (!d.value) error.value = err.response?.data?.error || 'Halaman belum bisa dimuat. Coba lagi sebentar.'
  } finally {
    loading.value = false
  }
}
onBeforeUnmount(() => robots?.remove())
</script>

<style scoped>
.mqp {
  min-height: 100dvh;
  background: #fbf9f3;
  color: #0b3b2a;
}
.mqp-top {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  padding: max(10px, env(safe-area-inset-top)) 16px 10px;
  background: #053d2c;
}
.mqp-brand { display: flex; align-items: center; gap: 10px; color: #fff; font-weight: 800; text-decoration: none; }
.mqp-main { display: grid; gap: 14px; max-width: 640px; margin: 0 auto; padding: 16px 16px 40px; }
.mqp-hero { padding: 18px; border-radius: 20px; background: linear-gradient(160deg, #0a5c40, #053d2c); color: #fff; }
.mqp-kicker { color: #fcd34d; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.02em; }
.mqp-hero h1 { margin: 6px 0 6px; font-size: 1.45rem; line-height: 1.25; overflow-wrap: anywhere; }
.mqp-hero p { margin: 0; opacity: 0.9; line-height: 1.5; font-size: 0.92rem; }
.mqp-hero .mqp-org { margin-top: 4px; opacity: 0.75; font-size: 0.84rem; }
.mqp-card { padding: 16px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 18px; background: #fff; }
.mqp-card h2 { margin: 0 0 8px; font-size: 1.08rem; }
.mqp-empty { text-align: center; }
.mqp-empty h1, .mqp-empty h2 { margin: 6px 0; }
.mqp-empty p { margin: 0; color: #5b6b62; }
.mqp-big { font-size: 2rem; }
.mqp-muted { margin: 0; color: #5b6b62; font-size: 0.86rem; }
.mqp-note { margin: 0; color: #5b6b62; font-size: 0.84rem; text-align: center; }
.mqp-passed { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.mqp-passed li { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 8px 10px; border-radius: 14px; background: #f1f7f3; }
.mqp-passed li > span:last-child { display: grid; min-width: 0; }
.mqp-passed strong { overflow-wrap: anywhere; }
.mqp-passed small { color: #5b6b62; }
.mqp-no {
  display: inline-grid;
  place-items: center;
  min-width: 46px;
  height: 36px;
  padding: 0 6px;
  border-radius: 10px;
  background: #0a5c40;
  color: #fff;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  flex: none;
}
.mqp-result { display: grid; justify-items: center; gap: 6px; padding: 20px 16px; border-radius: 20px; text-align: center; }
.mqp-result strong { font-size: 1.8rem; letter-spacing: 0.02em; }
.mqp-result p { margin: 0; max-width: 34ch; line-height: 1.5; }
.mqp-result.is-pass { background: #e3f1ea; color: #0a5c40; }
.mqp-result.is-wait { background: #fef3c7; color: #7c3a0d; }
.mqp-rule { font-size: 0.82rem; font-weight: 700; opacity: 0.85; }
/* before the announcement: one deep green stage with a quiet eight-point lattice */
.mqp.is-waiting {
  background-color: #053d2c;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' fill='none' stroke='%23fcd34d' stroke-opacity='.09'%3E%3Cpath d='M22 22h28v28H22zM36 16.2 55.8 36 36 55.8 16.2 36zM0 36h16.2M55.8 36H72M36 0v16.2M36 55.8V72'/%3E%3C/svg%3E"),
    radial-gradient(120% 70% at 50% 12%, #0d6b4b 0%, #053d2c 55%, #022418 100%);
}
.is-waiting .mqp-top { background: rgba(2, 36, 24, 0.92); }
.mqp ::selection { background: #fcd34d; color: #053d2c; }
.mqp-preview {
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  background: #fef3c7;
  color: #7c3a0d;
  font-weight: 800;
  text-align: center;
  letter-spacing: 0.02em;
}
.mqp-pdf {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 52px;
  border-radius: 14px;
  background: #0a5c40;
  color: #fff;
  font-weight: 800;
  text-decoration: none;
}
.mqp-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.mqp-tile { display: grid; gap: 2px; padding: 12px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 14px; background: #fff; }
.mqp-tile strong { font-size: 1.5rem; font-variant-numeric: tabular-nums; }
.mqp-tile span { color: #5b6b62; font-size: 0.82rem; }
.mqp-form header { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.mqp-form header h2 { margin: 0; }
.mqp-val { font-size: 1.4rem; font-weight: 800; color: #0a5c40; font-variant-numeric: tabular-nums; }
.mqp-val small, .mqp-part-head small { font-size: 0.78rem; color: #5b6b62; }
.mqp-part { margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(11, 59, 42, 0.15); }
.mqp-part-head { display: flex; justify-content: space-between; gap: 8px; }
.mqp-part-head span { font-weight: 800; font-variant-numeric: tabular-nums; }
.mqp-counts { margin: 4px 0 0; color: #475a50; font-size: 0.86rem; }
.mqp-ket { margin: 4px 0 0; padding: 6px 10px; border-radius: 10px; background: #fef9ec; color: #7c3a0d; font-size: 0.86rem; }
@media (min-width: 560px) {
  .mqp-tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>
