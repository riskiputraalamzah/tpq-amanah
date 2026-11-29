<template>
  <!-- What the wali will see, before (or after) the announcement: the group page and each santri's private page -->
  <div class="kg mq mqv">
    <router-link :to="`/dashboard/munaqosyah/${activityId}`" class="kg-back">← Kembali ke munaqosyah</router-link>
    <header class="mqv-head">
      <h1>Pratinjau hasil</h1>
      <p v-if="group?.title">{{ group.title }}</p>
      <p v-if="schedule" class="mqv-when">⏰ Tayang ke wali: <strong>{{ schedule }}</strong></p>
    </header>

    <PageSkeleton v-if="loading" :rows="3" label="Memuat pratinjau" />
    <p v-else-if="error" class="kg-note is-danger" role="alert">{{ error }}</p>

    <template v-else-if="group">
      <label class="kg-label" for="mqv-pick">Lihat halaman</label>
      <select id="mqv-pick" v-model="pick" class="kg-input mqv-pick">
        <option value="">Halaman grup WA (hanya yang lulus)</option>
        <option v-for="s in group.santri" :key="s.santriId" :value="s.santriId">
          {{ s.no ?? '–' }} · {{ s.name }} ({{ s.passed ? 'Lulus' : 'Belum lulus' }})
        </option>
      </select>
      <div class="mqv-nav">
        <button type="button" class="kg-btn kg-btn-sm" :disabled="index <= 0" @click="step(-1)">‹ Sebelumnya</button>
        <button type="button" class="kg-btn kg-btn-sm" :disabled="index >= group.santri.length - 1" @click="step(1)">Berikutnya ›</button>
      </div>
      <p class="mq-hint">Tampilan ini sama dengan yang nanti dibuka wali di HP. Nilai yang diubah sekarang langsung terlihat di sini.</p>

      <div class="mqv-phone">
        <MunaqosyahPublicView
          :key="pick || 'grup'"
          :mode="pick ? 'result' : 'group'"
          :preview="{ activityId, santriId: pick || null }"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import MunaqosyahPublicView from '@/views/MunaqosyahPublicView.vue'
import '@/views/dashboard/guru/kegiatan.css'
import '@/components/munaqosyah/munaqosyah.css'

const route = useRoute()
const activityId = String(route.params.id)
const loading = ref(true)
const error = ref('')
const group = ref(null)
const schedule = ref('')
const pick = ref(route.query.santri ? String(route.query.santri) : '')

// -1 = the group page, then the santri in number order
const index = computed(() => (pick.value ? group.value.santri.findIndex((s) => s.santriId === pick.value) : -1))
function step(dir) {
  const i = index.value + dir
  pick.value = i < 0 ? '' : group.value.santri[i]?.santriId || pick.value
}

onMounted(async () => {
  try {
    const [g, o] = await Promise.all([api.get(`/munaqosyah/${activityId}/preview`, { cache: false }), api.get(`/munaqosyah/${activityId}`, { cache: false })])
    group.value = g.data
    const at = o.data.munaq.scheduledPublishAt
    if (at) {
      schedule.value = new Date(at).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
    }
  } catch (err) {
    error.value = err.response?.data?.error || 'Pratinjau belum bisa dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.mqv { display: grid; gap: 10px; }
.mqv-head h1 { margin: 0; font-size: 1.4rem; font-weight: 800; }
.mqv-head p { margin: 2px 0 0; color: var(--body); }
.mqv-when { color: var(--gold) !important; }
.mqv-pick { font-weight: 700; }
.mqv-nav { display: flex; justify-content: space-between; gap: 8px; }
.mqv-nav .kg-btn { min-height: 44px; flex: 1; }
.mqv-phone {
  max-width: 430px;
  width: 100%;
  margin: 4px auto 0;
  border: 8px solid #0b3b2a;
  border-radius: 28px;
  overflow: hidden;
  background: #fbf9f3;
}
.mqv-phone :deep(.mqp) { min-height: 0; }
.mqv-phone :deep(.mqp-top) { position: static; }
</style>
