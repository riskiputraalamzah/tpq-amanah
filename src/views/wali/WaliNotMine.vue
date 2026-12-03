<template>
  <!-- "Ini bukan anak saya": from the child's card and the kabar alfa on WhatsApp. The link stops at once. -->
  <div>
    <PageSkeleton v-if="loading" :rows="2" label="Memuat data" />
    <p v-else-if="loadError" class="w-note is-danger" role="alert">{{ loadError }}</p>

    <div v-else-if="waiting" class="w-card w-center">
      <h1 class="w-title">Terima kasih sudah memberi tahu</h1>
      <p class="w-lead">Kabar tentang <strong>{{ waiting.name }}</strong> ke nomor Bapak/Ibu sudah dihentikan. Ustadz/ustadzah akan mengeceknya.</p>
      <router-link to="/wali" class="w-btn w-btn-primary">Ke beranda</router-link>
      <button type="button" class="w-btn w-btn-ghost nm-second" :disabled="busy" @click="undo">Salah tekan? Batalkan</button>
      <p v-if="error" class="w-note is-danger" role="alert">{{ error }}</p>
    </div>

    <form v-else-if="child" class="w-card" @submit.prevent="send">
      <h1 class="w-title">Bukan anak Bapak/Ibu?</h1>
      <p class="w-lead">Nomor ini tertaut dengan <strong>{{ child.name }}</strong> ({{ levelName(child.classId) }}).</p>
      <p class="w-note nm-note"><span>Setelah ditekan, kabar ananda ini <strong>langsung berhenti</strong> dikirim ke nomor Bapak/Ibu, dan guru jilidnya diberi tahu.</span></p>
      <div class="w-field">
        <label for="nm-note">Nama anak Bapak/Ibu yang sebenarnya (opsional)</label>
        <input id="nm-note" v-model="note" class="w-input" maxlength="120" autocomplete="off" placeholder="Contoh: Al Fatich, Jilid 2" />
      </div>
      <p v-if="error" class="w-note is-danger" role="alert">{{ error }}</p>
      <button type="submit" class="w-btn w-btn-primary" :disabled="busy">{{ busy ? 'Mengirim…' : `Ya, ${child.name} bukan anak saya` }}</button>
      <router-link to="/wali" class="w-btn w-btn-ghost nm-second">Batal</router-link>
    </form>

    <div v-else class="w-card w-center">
      <h1 class="w-title">Tidak ada yang perlu diubah</h1>
      <p class="w-lead">Santri ini sudah tidak tertaut dengan nomor Bapak/Ibu.</p>
      <router-link to="/wali" class="w-btn w-btn-primary">Ke beranda</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'

const route = useRoute()
const id = computed(() => String(route.params.santriId || ''))
const loading = ref(true)
const loadError = ref('')
const error = ref('')
const busy = ref(false)
const note = ref('')
const me = ref({ santri: [], disputes: [] })
const child = computed(() => (me.value.santri || []).find((s) => s.santriId === id.value) || null)
const waiting = computed(() => (me.value.disputes || []).find((s) => s.santriId === id.value) || null)
const levelName = (c) => (String(c) === '7' ? 'Marhalah' : c ? `Jilid ${c}` : 'belum ada jilid')

async function load() {
  try {
    const { data } = await api.get('/wali/me', { cache: false })
    me.value = data || {}
    loadError.value = ''
  } catch (err) {
    loadError.value = err.response?.data?.error || 'Data belum bisa dimuat. Coba lagi.'
  } finally {
    loading.value = false
  }
}
async function act(fn) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await fn()
    await load()
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum terkirim. Coba lagi.'
  } finally {
    busy.value = false
  }
}
const send = () => act(() => api.post(`/wali/santri/${id.value}/not-mine`, { note: note.value }))
const undo = () => act(() => api.delete(`/wali/santri/${id.value}/not-mine`))
onMounted(load)
</script>

<style scoped>
.nm-note { margin: 0 0 14px; }
.nm-second { margin-top: 10px; }
</style>
