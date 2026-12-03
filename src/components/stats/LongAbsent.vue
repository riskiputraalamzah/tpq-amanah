<template>
  <!-- "Lama tidak masuk": not once hadir in two weeks. Only read when the button is pressed, never by itself. -->
  <div class="la">
    <div class="la-head">
      <p><strong>Lama tidak masuk</strong><span>Santri yang 14 hari ini tidak pernah hadir.</span></p>
      <button type="button" class="la-btn" :disabled="busy" @click="check">{{ busy ? 'Memeriksa…' : list ? 'Periksa lagi' : 'Periksa' }}</button>
    </div>
    <p v-if="error" class="la-error" role="alert">{{ error }}</p>
    <p v-else-if="list && !list.length" class="la-none" role="status">Tidak ada. Semua santri pernah hadir dalam 14 hari ini.</p>
    <ul v-else-if="list" class="la-list" role="status">
      <li v-for="x in list" :key="x.santriId" class="la-row">
        <span class="la-main"><strong>{{ x.name }}</strong><small>{{ levelName(x.classId) }} · {{ detail(x) }}</small></span>
        <router-link class="la-btn" :to="{ path: '/dashboard/santri', query: { cari: x.name } }" :aria-label="`Buka ${x.name} di Data Santri untuk dinonaktifkan`">Nonaktifkan</router-link>
      </li>
    </ul>
    <p v-if="list?.length" class="la-help">Pastikan dulu ke walinya. Bila memang berhenti, nonaktifkan: riwayatnya tetap tersimpan.</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import api from '@/services/api'

const props = defineProps({ url: { type: String, required: true } })
const list = ref(null)
const busy = ref(false)
const error = ref('')
const levelName = (id) => (String(id) === '7' ? 'Marhalah' : `Jilid ${id}`)
const detail = (x) =>
  [x.alfa && `${x.alfa} alfa`, x.izin && `${x.izin} izin`, x.sakit && `${x.sakit} sakit`, x.blank && `${x.blank} belum dicatat`].filter(Boolean).join(', ') || 'tidak ada catatan'
async function check() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await api.get(props.url, { cache: false })
    list.value = data || []
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum bisa diperiksa. Coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.la {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(11, 59, 42, 0.1);
}
.la-head,
.la-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.la-head p {
  flex: 1;
  display: grid;
  margin: 0;
}
.la-head span,
.la-main small,
.la-help {
  font-size: 0.86rem;
  color: #5b6b62;
}
.la-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(11, 59, 42, 0.22);
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  color: #0b3b2a;
  text-decoration: none;
  cursor: pointer;
}
.la-btn:disabled {
  opacity: 0.6;
}
.la-btn:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
.la-list {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.la-row {
  padding: 10px 0;
  border-top: 1px solid rgba(11, 59, 42, 0.07);
}
.la-main {
  flex: 1;
  min-width: 0;
}
.la-main strong,
.la-main small {
  display: block;
  overflow-wrap: anywhere;
}
.la-none,
.la-error,
.la-help {
  margin: 8px 0 0;
}
.la-none {
  color: #0a5c40;
  font-weight: 600;
}
.la-error {
  color: #8e1b12;
}
</style>
