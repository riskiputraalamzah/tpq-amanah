<template>
  <!-- Per jilid (backend utils/attendance_stats.js): how many wali are linked, and the attendance of this month.
       The numbers come with the dashboard's own answer: opening a tab or a jilid asks the server nothing. -->
  <section class="js" aria-labelledby="js-title">
    <h2 id="js-title" class="js-title">{{ title }}</h2>
    <div class="js-tabs" role="tablist" aria-label="Statistik">
      <button type="button" role="tab" :aria-selected="tab === 'wali'" :class="{ active: tab === 'wali' }" @click="tab = 'wali'">Wali tertaut</button>
      <button type="button" role="tab" :aria-selected="tab === 'hadir'" :class="{ active: tab === 'hadir' }" @click="tab = 'hadir'">Kehadiran {{ monthName }}</button>
    </div>

    <!-- wali -->
    <template v-if="tab === 'wali'">
      <p class="js-lead"><strong>{{ linked }}</strong> dari {{ count }} santri tertaut<template v-if="count - linked">, <strong>kurang {{ count - linked }}</strong></template>.</p>
      <ul class="js-list">
        <li v-for="j in rows" :key="j.classId">
          <router-link class="js-row" :to="{ path: '/dashboard/wali-santri', query: { jilid: j.classId, tampil: j.unlinked ? 'unlinked' : 'all' } }">
            <span class="js-name">{{ j.name }}</span>
            <span class="js-track" aria-hidden="true"><span class="is-hadir" :style="{ width: `${j.count ? (j.linked / j.count) * 100 : 0}%` }"></span></span>
            <span class="js-num"><strong>{{ j.linked }}</strong>/{{ j.count }}</span>
            <span class="js-side" :class="j.unlinked ? 'is-left' : 'is-done'">{{ j.unlinked ? `kurang ${j.unlinked}` : 'lengkap' }}</span>
          </router-link>
        </li>
      </ul>
      <p class="js-help">Ketuk jilid untuk melihat santri yang belum tertaut.</p>
    </template>

    <!-- attendance -->
    <template v-else>
      <p v-if="!stats.total.total" class="js-lead">Belum ada absen santri tercatat di bulan {{ monthName }}.</p>
      <template v-else>
        <p class="js-lead"><strong class="js-big">{{ stats.total.presentPct }}%</strong> hadir dari {{ stats.total.total }} catatan</p>
        <ul class="js-legend" aria-label="Jumlah bulan ini">
          <li v-for="st in STATUS" :key="st.key"><span class="js-dot" :class="`is-${st.key}`" aria-hidden="true"></span><strong>{{ stats.total[st.key] }}</strong> {{ st.label }}</li>
          <li v-if="stats.total.blank" class="js-blank"><strong>{{ stats.total.blank }}</strong> belum dicatat</li>
        </ul>
        <ul class="js-list">
          <li v-for="j in rows" :key="j.classId" class="js-item">
            <button type="button" class="js-att" :aria-expanded="open === j.classId" @click="open = open === j.classId ? '' : j.classId">
              <span class="js-att-top">
                <span class="js-name">{{ j.name }}</span>
                <strong class="js-pct">{{ j.presentPct === null ? '–' : `${j.presentPct}%` }}</strong>
                <span class="js-go" aria-hidden="true">{{ open === j.classId ? '▾' : '▸' }}</span>
              </span>
              <span class="js-track is-tall" aria-hidden="true"><span v-for="p in parts(j)" :key="p.key" :class="`is-${p.key}`" :style="{ width: `${p.pct}%` }"></span></span>
              <span class="js-att-sub">
                Hadir {{ j.hadir }} · Izin {{ j.izin }} · Sakit {{ j.sakit }} · Alfa {{ j.alfa }}<template v-if="j.blank"> · <span class="js-blank">{{ j.blank }} belum dicatat</span></template>
              </span>
              <span v-if="j.oftenAlfa" class="js-often">{{ j.oftenAlfa }} santri alfa lebih dari {{ stats.limit }}×</span>
            </button>
            <table v-if="open === j.classId" class="js-kids">
              <caption class="sr-only">Kehadiran santri {{ j.name }} bulan {{ monthName }}</caption>
              <thead><tr><th scope="col">Santri</th><th v-for="st in STATUS" :key="st.key" scope="col"><abbr :title="st.label">{{ st.short }}</abbr></th></tr></thead>
              <tbody>
                <tr v-for="k in j.santri" :key="k.id" :class="{ 'is-often': k.alfa > stats.limit }">
                  <th scope="row">{{ k.name }}</th>
                  <td v-for="st in STATUS" :key="st.key" :class="{ 'is-zero': !k[st.key] }">{{ k[st.key] }}</td>
                </tr>
                <tr v-if="!j.santri.length"><td colspan="5">Belum ada santri.</td></tr>
              </tbody>
            </table>
          </li>
        </ul>
        <p class="js-help">Persen dihitung dari yang tercatat. Ketuk jilid untuk melihat nama santri.</p>
      </template>
    </template>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  stats: { type: Object, required: true }, // { month, limit, total, jilid, attention }
  title: { type: String, default: 'Per jilid' },
})
const STATUS = [
  { key: 'hadir', label: 'hadir', short: 'H' },
  { key: 'izin', label: 'izin', short: 'I' },
  { key: 'sakit', label: 'sakit', short: 'S' },
  { key: 'alfa', label: 'alfa', short: 'A' },
]
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const monthName = computed(() => MONTHS[Number(props.stats.month.slice(5, 7)) - 1])
const tab = ref('wali')
// a jilid with nobody in it and nothing recorded is left out
const rows = computed(() => props.stats.jilid.filter((j) => j.count || j.total))
const open = ref(props.stats.jilid.length === 1 ? props.stats.jilid[0].classId : '')
const linked = computed(() => props.stats.jilid.reduce((n, j) => n + j.linked, 0))
const count = computed(() => props.stats.jilid.reduce((n, j) => n + j.count, 0))
const parts = (j) => STATUS.map((st) => ({ key: st.key, pct: j.total ? (j[st.key] / j.total) * 100 : 0 })).filter((p) => p.pct > 0)
</script>

<style scoped>
.js {
  --hadir: #1f8a5b;
  --izin: #2f6fb3;
  --sakit: #d08a1e;
  --alfa: #c0392b;
  padding: 16px;
  border-radius: 18px;
  background: #fff;
  border: 1px solid rgba(11, 59, 42, 0.1);
  color: #0b3b2a;
}
.js-title {
  margin: 0 0 12px;
  font-size: 1.05rem;
  font-weight: 800;
}
.js-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  margin-bottom: 12px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(11, 59, 42, 0.06);
}
.js-tabs button {
  min-height: 44px;
  padding: 0 6px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  color: #3b4a42;
  cursor: pointer;
}
.js-tabs button.active {
  background: #fff;
  color: #0b3b2a;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.js-lead {
  margin: 0 0 8px;
  color: #475a50;
  font-variant-numeric: tabular-nums;
}
.js-lead strong {
  color: #0b3b2a;
}
.js-lead .js-big {
  font-size: 1.6rem;
  font-weight: 800;
  color: #0a5c40;
}
.js-list {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.js-list > li + li {
  border-top: 1px solid rgba(11, 59, 42, 0.07);
}
.js-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) 54px 76px;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  color: inherit;
  text-decoration: none;
  font-variant-numeric: tabular-nums;
}
.js-name {
  font-weight: 700;
}
.js-num {
  text-align: right;
  color: #475a50;
}
.js-num strong {
  color: #0b3b2a;
}
.js-side {
  text-align: right;
  font-size: 0.86rem;
  font-weight: 700;
}
.js-side.is-left {
  color: #b45309;
}
.js-side.is-done {
  color: #0a5c40;
}
.js-track {
  display: flex;
  height: 8px;
  border-radius: 999px;
  background: #e6ece8;
  overflow: hidden;
}
.js-track.is-tall {
  height: 10px;
  gap: 1px;
}
.is-hadir { background: var(--hadir); }
.is-izin { background: var(--izin); }
.is-sakit { background: var(--sakit); }
.is-alfa { background: var(--alfa); }
.js-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0 0 8px;
  padding: 0;
  list-style: none;
  font-size: 0.88rem;
  color: #475a50;
}
.js-legend strong {
  color: #0b3b2a;
}
.js-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 5px;
  border-radius: 3px;
}
.js-blank,
.js-legend .js-blank strong {
  color: #8a5a08;
}
.js-att {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 12px 0;
  border: 0;
  background: none;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
}
.js-att-top {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.js-att-top .js-name {
  flex: 1;
}
.js-pct {
  font-size: 1.05rem;
  font-variant-numeric: tabular-nums;
}
.js-go {
  color: #0a5c40;
}
.js-att-sub {
  font-size: 0.88rem;
  color: #475a50;
  font-variant-numeric: tabular-nums;
}
.js-often {
  justify-self: start;
  padding: 3px 10px;
  border-radius: 999px;
  background: #fef3c7;
  font-size: 0.84rem;
  font-weight: 700;
  color: #7c3a0d;
}
.js-kids {
  width: 100%;
  margin: 0 0 12px;
  border-collapse: collapse;
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}
.js-kids th,
.js-kids td {
  padding: 8px 4px;
  border-top: 1px solid rgba(11, 59, 42, 0.07);
  text-align: center;
}
.js-kids thead th {
  border-top: 0;
  font-weight: 700;
  color: #475a50;
}
.js-kids abbr {
  text-decoration: none;
}
.js-kids th:first-child {
  text-align: left;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.js-kids td {
  width: 36px;
}
.js-kids .is-zero {
  color: #93a099;
}
.js-kids .is-often th,
.js-kids .is-often td:last-child {
  color: #7c3a0d;
  font-weight: 800;
}
.js-help {
  margin: 8px 0 0;
  font-size: 0.86rem;
  color: #5b6b62;
}
.js-row:focus-visible,
.js-att:focus-visible,
.js-tabs button:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
  border-radius: 10px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
