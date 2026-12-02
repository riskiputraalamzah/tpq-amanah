<template>
  <!-- while loading: the card's place, so the dashboard does not jump down when it arrives (utils/cardMemory.js) -->
  <section v-if="loading && expected" class="lpj-card lpj-skeleton" role="status" aria-busy="true">
    <span class="sr-only">Memuat kelengkapan LPJ</span>
    <div class="lpj-head" aria-hidden="true">
      <span class="bone bone-title"></span>
      <span class="bone bone-period"></span>
    </div>
    <span class="bone bone-line" aria-hidden="true"></span>
    <span class="bone bone-line bone-short" aria-hidden="true"></span>
  </section>
  <section v-else-if="status?.batch || status?.kepalaSignatureNeeded" class="lpj-card" :class="done ? 'is-ready' : 'is-todo'" aria-labelledby="lpj-card-title">
    <div class="lpj-head">
      <h2 id="lpj-card-title">Kelengkapan LPJ</h2>
      <span class="period">{{ (status.batch || status.kepalaSignatureNeeded).rangeLabel }}</span>
    </div>

    <p v-if="done" class="done">
      Alhamdulillah, data Anda untuk LPJ ini sudah lengkap. Jazakumullahu khairan. ✓
    </p>

    <template v-else>
      <p class="intro">Admin sedang menyiapkan LPJ. Mohon lengkapi yang berikut ini (ketuk bulannya untuk langsung membuka):</p>
      <ul class="todo">
        <li v-if="status.kepalaSignatureNeeded">
          <div class="text">
            <strong>Tanda tangan Kepala TPQ</strong>
            <span>Belum disimpan. Dipakai di bagian "Mengetahui" pada LPJ dan rapor.</span>
          </div>
          <router-link to="/dashboard/profile#ttd-kepala" class="btn">Tanda tangani</router-link>
        </li>
        <li v-if="status.missingSignature">
          <div class="text">
            <strong>Tanda tangan digital belum dibuat</strong>
            <span>Cukup gambar sekali; dipakai di daftar hadir dan jurnal mengajar LPJ.</span>
          </div>
          <router-link to="/dashboard/profile#ttd" class="btn">Buat Tanda Tangan</router-link>
        </li>
        <li v-if="status.missingProfile?.length">
          <div class="text">
            <strong>Data diri untuk SPTJM</strong>
            <span>{{ status.missingProfile.join(', ') }} belum diisi</span>
          </div>
          <router-link to="/dashboard/profile" class="btn">Lengkapi Profil</router-link>
        </li>
        <li v-if="attendanceMonths.length">
          <div class="text">
            <strong>Belum absen {{ status.gaps.missingAttendance.length }} hari</strong>
            <div class="months">
              <router-link v-for="m in attendanceMonths" :key="m.period" :to="attendanceLink(m.period)" class="month-chip">
                {{ m.label }} · {{ m.count }} hari
              </router-link>
            </div>
          </div>
          <router-link :to="attendanceLink(attendanceMonths[0].period)" class="btn">Isi Absensi</router-link>
        </li>
        <li v-if="kbmMonths.length">
          <div class="text">
            <strong>KBM belum dibuat / belum lengkap {{ kbmDates.length }} hari</strong>
            <div class="months">
              <router-link v-for="m in kbmMonths" :key="m.period" :to="kbmLink(m.first)" class="month-chip">
                {{ m.label }} · {{ m.count }} hari
              </router-link>
            </div>
          </div>
          <router-link :to="kbmLink(kbmMonths[0].first)" class="btn">Buka KBM</router-link>
        </li>
      </ul>
      <p v-if="attendanceMonths.length && kbmMonths.length" class="tip">Isi absensi dulu, lalu KBM di tanggal yang sama.</p>
    </template>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { expectCard, rememberCard } from '@/utils/cardMemory'
import { groupByMonth, kbmGapDates, kbmLink, attendanceLink } from '@/utils/lpjChecklist'

// Loaded after the rest of the dashboard and never blocks it; shows nothing for teachers not in an LPJ.
const status = ref(null)
const loading = ref(true)
const authStore = useAuthStore()
const uid = authStore.user?.uid || authStore.user?.id || ''
// a skeleton only for a teacher who had the card last time (or opens the Dashboard on this phone for the first time)
const expected = expectCard('lpj', uid, true)

const done = computed(() => !!status.value?.batch && status.value.ready && !status.value.kepalaSignatureNeeded)
const kbmDates = computed(() => kbmGapDates(status.value?.gaps))
const kbmMonths = computed(() => groupByMonth(kbmDates.value))
const attendanceMonths = computed(() => groupByMonth(status.value?.gaps?.missingAttendance || []))

onMounted(async () => {
  try {
    const { data } = await api.get('/lpj/me', { timeout: 30000 })
    status.value = data
  } catch {
    status.value = null
  } finally {
    loading.value = false
    rememberCard('lpj', uid, !!(status.value?.batch || status.value?.kepalaSignatureNeeded))
  }
})
</script>

<style scoped>
.lpj-card.lpj-skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-left-color: var(--gray-200);
}

.lpj-skeleton .lpj-head {
  margin-bottom: 0;
}

.bone {
  display: block;
  height: 0.9rem;
  border-radius: 8px;
  background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
  background-size: 200% 100%;
  animation: lpj-shimmer 1.5s ease-in-out infinite;
}

.bone-title {
  width: 150px;
  height: 1.1rem;
}

.bone-period {
  width: 120px;
}

.bone-line {
  width: 100%;
}

.bone-short {
  width: 55%;
}

@keyframes lpj-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .bone { animation: none; }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.lpj-card {
  margin-bottom: var(--space-xl, 24px);
  padding: 16px 18px;
  background: #fff;
  border: 1px solid var(--gray-200);
  border-left: 5px solid #f59e0b;
  border-radius: 14px;
}

.lpj-card.is-ready {
  border-left-color: #2e7d32;
}

.lpj-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
  margin-bottom: 6px;
}

.lpj-head h2 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--primary-dark);
}

.period {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--gray-600);
}

.done {
  margin: 0;
  color: #2e7d32;
  font-weight: 600;
  font-size: 0.92rem;
}

.intro {
  margin: 0 0 10px;
  font-size: 0.88rem;
  color: var(--gray-700);
}

.todo {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.todo li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 10px 12px;
  background: #fffbeb;
  border-radius: 10px;
}

.text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1 1 220px;
}

.text strong {
  font-size: 0.9rem;
  color: #92400e;
}

.text span {
  font-size: 0.82rem;
  color: var(--gray-700);
  overflow-wrap: anywhere;
}

.months {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.month-chip {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid #fcd34d;
  background: #fff;
  color: #92400e;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.month-chip:hover {
  border-color: #d97706;
}

.month-chip:focus-visible,
.btn:focus-visible {
  outline: 3px solid var(--primary-300, #81c784);
  outline-offset: 2px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 16px;
  border-radius: 10px;
  background: var(--primary);
  color: #fff;
  font-weight: 600;
  font-size: 0.88rem;
  text-decoration: none;
  white-space: nowrap;
}

.tip {
  margin: 8px 0 0;
  font-size: 0.8rem;
  color: var(--gray-600);
}
</style>
