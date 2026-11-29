<template>
  <div class="kg" :class="{ 'is-admin': isAdmin }">
    <header class="kg-head">
      <div>
        <h1>{{ isMunaq ? 'Munaqosyah' : 'Kegiatan' }}</h1>
        <p v-if="isMunaq">Ujian munaqosyah: peserta, biaya, nomor peserta, dan nilai setelah tes. Orang tua melihat perkembangannya di portal wali.</p>
        <p v-else>Munaqosyah, wisuda, dan kegiatan lain beserta pesertanya. Orang tua melihat status ananda di portal wali.</p>
      </div>
      <button v-if="canManage && allowedTypes.length" type="button" class="kg-btn kg-btn-primary" @click="openForm">{{ isMunaq ? '+ Munaqosyah baru' : '+ Kegiatan baru' }}</button>
    </header>

    <PageSkeleton v-if="loading" :rows="4" label="Memuat kegiatan" />
    <p v-else-if="loadError" class="kg-note is-danger" role="alert">{{ loadError }}</p>
    <p v-else-if="!activities.length" class="kg-empty">
      Belum ada kegiatan. Tekan <strong>+ Kegiatan baru</strong> untuk membuat yang pertama.
    </p>

    <ul v-else class="kg-list">
      <li v-for="a in activities" :key="a.id">
        <router-link :to="linkFor(a)" class="kg-card">
          <span class="kg-card-top">
            <strong>{{ a.title }}</strong>
            <span class="kg-pill" :class="a.status === 'open' ? 'is-ok' : 'is-idle'">{{ a.status === 'open' ? 'Berjalan' : 'Selesai' }}</span>
          </span>
          <span class="kg-sub">
            {{ a.typeLabel }}<template v-if="a.date"> · {{ dayLabel(a.date) }}</template>
            <template v-if="a.createdByName"> · oleh {{ a.createdByName }}</template>
          </span>
          <span class="kg-meta">
            <span><strong>{{ a.participantCount }}</strong> peserta</span>
            <span v-if="a.fee">Biaya {{ formatRupiah(a.fee) }}</span>
            <span v-else>Tanpa biaya</span>
            <span v-if="!a.showToWali">Tidak tampil di portal wali</span>
          </span>
        </router-link>
      </li>
    </ul>

    <KegiatanForm v-if="form" :types="allowedTypes" :books="books" :busy="busy" :error="formError" :errors="formErrors" @close="form = false" @save="create" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import KegiatanForm from '@/components/KegiatanForm.vue'
import { useAuthStore } from '@/stores/auth'
import { ACTIVITY_TYPES, dayLabel, formatRupiah } from '@/utils/kegiatan'
import './kegiatan.css'

// kind "munaqosyah": the Munaqosyah menu (only munaqosyah activities, created as munaqosyah)
const props = defineProps({ kind: { type: String, default: '' } })
const isMunaq = computed(() => props.kind === 'munaqosyah')

const router = useRouter()
const auth = useAuthStore()
const isAdmin = computed(() => auth.user?.role === 'admin')
const features = computed(() => auth.user?.permissions?.features || [])
const allowedTypes = computed(() => {
  if (isMunaq.value) return ['munaqosyah']
  const all = ACTIVITY_TYPES.map((t) => t.value)
  if (isAdmin.value) return all
  return all.filter((t) => (t === 'munaqosyah' ? features.value.includes('munaqosyah') : features.value.includes('kegiatan-manage')))
})
// a munaqosyah opens on the Munaqosyah pages (its panel lives there)
const linkFor = (a) => (a.type === 'munaqosyah' ? `/dashboard/munaqosyah/${a.id}` : `/dashboard/kegiatan/${a.id}`)
const loading = ref(true)
const loadError = ref('')
const activities = ref([])
const canManage = ref(false)
const books = ref([])
const form = ref(false)
const busy = ref(false)
const formError = ref('')
const formErrors = ref({})

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await api.get('/activities', { cache: false, params: isMunaq.value ? { type: 'munaqosyah' } : {} })
    activities.value = data.activities || []
    canManage.value = !!data.canManage
  } catch (err) {
    loadError.value = err.response?.data?.error || 'Kegiatan belum bisa dimuat.'
  } finally {
    loading.value = false
  }
}

async function openForm() {
  formError.value = ''
  formErrors.value = {}
  try {
    const { data } = await api.get('/activities/books', { cache: false })
    books.value = data || []
  } catch {
    books.value = []
  }
  form.value = true
}

async function create(payload) {
  busy.value = true
  formError.value = ''
  formErrors.value = {}
  try {
    const { data } = await api.post('/activities', payload)
    router.push(linkFor(data.activity))
  } catch (err) {
    formErrors.value = err.response?.data?.fields || {}
    formError.value = err.response?.data?.error || 'Kegiatan belum tersimpan.'
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>
