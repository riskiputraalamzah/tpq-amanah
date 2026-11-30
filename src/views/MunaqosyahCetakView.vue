<template>
  <div class="mqc">
    <!-- Laporan Hasil Munaqosyah as on paper: print / save as PDF (A4 portrait). Opened from the private result link. -->
    <div class="mqc-tools no-print">
      <router-link :to="`/munaqosyah/hasil/${token}`" class="mqc-back">‹ Kembali ke hasil</router-link>
      <button type="button" class="mqc-btn" :disabled="!d" @click="print">Cetak / Simpan PDF</button>
      <p>Pilih <b>"Simpan sebagai PDF"</b> di jendela cetak untuk menyimpan ke HP. Geser ke samping untuk melihat seluruh halaman.</p>
    </div>
    <PageSkeleton v-if="loading" :rows="5" label="Menyiapkan laporan" />
    <p v-else-if="error" class="mqc-error" role="alert">{{ error }}</p>
    <MunaqosyahPaper v-else-if="d" :d="d" :sk-url="skUrl" />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import MunaqosyahPaper from '@/components/munaqosyah/MunaqosyahPaper.vue'

const props = defineProps({ token: { type: String, required: true } })
const loading = ref(true)
const error = ref('')
const d = ref(null)
const skUrl = ref('')
const print = () => window.print()

let robots = null
onMounted(async () => {
  robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)
  try {
    const { data } = await api.get(`/munaqosyah/public/s/${props.token}`, { cache: false })
    if (!data.published) throw Object.assign(new Error(), { response: { data: { error: 'Hasil belum diumumkan.' } } })
    if (data.hasSk) skUrl.value = (await api.get(`/munaqosyah/public/s/${props.token}/sk`, { cache: false }).catch(() => ({ data: {} }))).data.dataUrl || ''
    d.value = data
    document.title = `Hasil Munaqosyah ${data.santri.name}`
  } catch (err) {
    error.value = err.response?.data?.error || 'Laporan belum bisa dimuat.'
  } finally {
    loading.value = false
  }
})
onBeforeUnmount(() => robots?.remove())
</script>

<style scoped>
.mqc { min-height: 100dvh; padding: 16px; background: #eceae3; }
.mqc-tools { display: grid; gap: 8px; max-width: 794px; margin: 0 auto 14px; }
.mqc-tools p { margin: 0; color: #475a50; font-size: 0.86rem; }
.mqc-back { color: #0a5c40; font-weight: 700; text-decoration: none; min-height: 44px; display: flex; align-items: center; }
.mqc-btn { min-height: 48px; border: 0; border-radius: 12px; background: #0a5c40; color: #fff; font-weight: 800; font-size: 1rem; cursor: pointer; }
.mqc-btn:disabled { opacity: 0.5; }
.mqc-error { max-width: 794px; margin: 0 auto; color: #8e1b12; }
</style>

<style>
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  html, body { background: #fff !important; }
  .mqc { padding: 0 !important; background: #fff !important; }
  .no-print { display: none !important; }
}
</style>
