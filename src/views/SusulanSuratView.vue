<template>
  <div class="sps">
    <!-- Print / save as PDF: the wali's retake statement (the wali's signed one, or the teacher's copy / example) -->
    <div class="sps-tools no-print">
      <router-link :to="back" class="sps-back">‹ Kembali</router-link>
      <button type="button" class="sps-btn" :disabled="!letter" @click="print">Cetak / Simpan PDF</button>
      <p>Pilih <b>"Simpan sebagai PDF"</b> di jendela cetak untuk menyimpan ke HP. Geser ke samping untuk melihat seluruh halaman.</p>
    </div>
    <PageSkeleton v-if="loading" :rows="5" label="Menyiapkan surat" />
    <p v-else-if="error" class="sps-error" role="alert">{{ error }}</p>
    <div v-else-if="letter" class="sps-scroll"><SusulanLetter :letter="letter" /></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import SusulanLetter from '@/components/munaqosyah/SusulanLetter.vue'

const props = defineProps({
  activityId: { type: String, required: true },
  santriId: { type: String, required: true },
  staff: { type: Boolean, default: false },
})
const loading = ref(true)
const error = ref('')
const letter = ref(null)
const back = computed(() => (props.staff ? `/dashboard/munaqosyah/${props.activityId}` : `/wali/santri/${props.santriId}/susulan/${props.activityId}`))
const print = () => window.print()

onMounted(async () => {
  try {
    const url = props.staff ? `/munaqosyah/${props.activityId}/susulan/${props.santriId}/surat` : `/wali/santri/${props.santriId}/susulan/${props.activityId}/surat`
    const { data } = await api.get(url, { cache: false })
    letter.value = data.letter
    document.title = `Surat Pernyataan Susulan ${data.letter.santri.name}`
  } catch (err) {
    error.value = err.response?.data?.error || 'Surat belum bisa dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.sps { min-height: 100dvh; padding: 16px; background: #eceae3; }
.sps-tools { display: grid; gap: 8px; max-width: 794px; margin: 0 auto 14px; }
.sps-tools p { margin: 0; color: #475a50; font-size: 0.86rem; }
.sps-back { display: flex; align-items: center; min-height: 44px; color: #0a5c40; font-weight: 700; text-decoration: none; }
.sps-btn { min-height: 48px; border: 0; border-radius: 12px; background: #0a5c40; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer; }
.sps-btn:disabled { opacity: 0.5; }
.sps-error { max-width: 794px; margin: 0 auto; color: #8e1b12; }
.sps-scroll { overflow-x: auto; }
</style>

<style>
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  html, body { background: #fff !important; }
  .sps { padding: 0 !important; background: #fff !important; }
  .sps-scroll { overflow: visible !important; }
  .no-print { display: none !important; }
}
</style>
