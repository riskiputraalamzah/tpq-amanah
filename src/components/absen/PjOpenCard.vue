<template>
  <!-- PJ Absen (backend services/absen_pj_service.js): the first teacher who opens today's sesi answers for its roll
       call. Hold to open; a teacher not marked present yet is marked hadir in the same hold.
       kbm: on the KBM form of a sesi nobody opened; the teacher may also fill in only their own jilid (emits skip). -->
  <section class="po" :class="{ 'is-join': joining }" aria-live="polite">
    <div class="po-head">
      <span class="po-badge" aria-hidden="true">{{ joining ? '🤝' : '📋' }}</span>
      <div>
        <h2 class="po-title">{{ title }}</h2>
        <p class="po-lead">{{ lead }}</p>
      </div>
    </div>
    <ul v-if="kbm && !joining" class="po-points">
      <li><strong>Jadi PJ</strong>: Antum bertanggung jawab atas absen semua jilid sesi {{ slotLabel }}.</li>
      <li><strong>{{ levelName }} saja</strong>: Antum hanya bertanggung jawab atas {{ levelName }}. PJ sesi menunggu guru lain.</li>
    </ul>
    <ul v-else-if="!joining" class="po-points">
      <li>Antum menjadi <strong>PJ Absen sesi {{ slotLabel }}</strong> hari ini.</li>
      <li>Santri yang belum terlihat saat doa pembuka boleh dikosongkan dulu, nanti dipastikan guru KBM-nya.</li>
      <li>Bila guru jilidnya tidak masuk, santri yang masih kosong menjadi tanggung jawab Antum.</li>
    </ul>
    <p v-if="needsHadir" class="po-hadir">
      Antum belum absen hadir. Dengan menahan tombol ini, kehadiran Antum hari ini ikut tercatat<template v-if="early">
        sebagai <strong>datang awal, bantu sesi {{ slotLabel }}</strong></template>.
    </p>
    <p v-if="error" class="po-error" role="alert">
      {{ error }}
      <router-link v-if="errorCode === 'GURU_NOT_HADIR'" to="/dashboard/attendance" class="po-link">Buka Absensi</router-link>
    </p>
    <HoldConfirm
      :label="holdLabel"
      :sub="'Tekan dan tahan sampai cahayanya penuh'"
      :holding-label="'Tahan terus…'"
      :busy-label="joining ? 'Mencatat…' : 'Membuka absen…'"
      :busy="busy"
      :tone="joining ? 'gold' : 'emerald'"
      :duration="PJ_HOLD_MS"
      pulses
      @progress="fx.holding"
      @release="fx.release"
      @confirm="submit"
    />
    <button v-if="kbm && !joining" type="button" class="po-skip" :disabled="busy" @click="emit('skip')">Hanya isi {{ levelName }}</button>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { usePjFx, PJ_HOLD_MS } from '@/composables/usePjFx'
import HoldConfirm from './HoldConfirm.vue'

const props = defineProps({
  date: { type: String, required: true },
  slot: { type: String, required: true },
  slotLabel: { type: String, required: true },
  pj: { type: Object, default: null }, // the sesi's PJ: joining as a helper
  needsHadir: { type: Boolean, default: false },
  early: { type: Boolean, default: false },
  kbm: { type: Boolean, default: false },
  levelName: { type: String, default: '' },
})
const emit = defineEmits(['opened', 'skip'])

const fx = usePjFx()
const auth = useAuthStore()
const busy = ref(false)
const error = ref('')
const errorCode = ref('')
const joining = computed(() => !!props.pj)

const title = computed(() => (props.kbm && !joining.value ? `Sesi ${props.slotLabel} belum punya PJ Absen` : joining.value ? `Bantu absen sesi ${props.slotLabel}` : `Buka Absen Sesi ${props.slotLabel}`))
const lead = computed(() =>
  joining.value
    ? `PJ Absen sesi ini ${props.pj.guruName}. Catat kehadiran Antum dulu, lalu Antum bisa ikut mengabsen santri.`
    : props.kbm ? 'Pilih dulu, lalu form KBM terbuka di sini.' : 'Absen awal saat doa pembuka. Yang membuka absen sesi ini bertanggung jawab atas absennya.',
)
const holdLabel = computed(() => {
  if (joining.value) return 'Tahan: catat hadir & bantu absen'
  if (props.kbm) return 'Tahan untuk menjadi PJ'
  return props.needsHadir ? `Tahan: catat hadir & buka absen ${props.slotLabel}` : `Tahan untuk buka absen ${props.slotLabel}`
})
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  errorCode.value = ''
  fx.waiting(joining.value ? 'Mencatat kehadiran…' : 'Membuka absen…')
  try {
    // the hold is the confirmation of being here now: also for the teacher's own attendance
    const { data } = await api.post('/santri-presence/pj/open', { date: props.date, slot: props.slot, confirmHadir: true })
    const pj = data.role === 'pj'
    const name = auth.user?.displayName || ''
    fx.win({
      seal: pj,
      slotLabel: props.slotLabel,
      headline: pj ? `Selamat bertugas${name ? `, ${name}` : ''}` : 'Siap membantu!',
      detail: pj
        ? `Antum PJ Absen sesi ${props.slotLabel} hari ini. Silakan absen santri saat doa pembuka.`
        : `Kehadiran Antum tercatat. PJ sesi ini ${data.pj?.guruName || ''}.`,
    })
    // the page refreshes behind the effect
    emit('opened', data)
  } catch (err) {
    const data = err.response?.data || {}
    errorCode.value = data.code || ''
    error.value = data.error || 'Absen belum bisa dibuka. Coba lagi.'
    fx.fail(error.value)
    if (data.code === 'PJ_GURU_ONLY' || data.notOpenYet) emit('opened', null)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.po {
  margin: 0 0 14px;
  padding: 16px;
  border-radius: 20px;
  background: linear-gradient(160deg, #ffffff 0%, #f3faf6 100%);
  border: 1px solid rgba(10, 92, 64, 0.22);
  box-shadow: 0 14px 30px -24px rgba(5, 61, 44, 0.55);
  color: #0b3b2a;
}
.po.is-join {
  background: linear-gradient(160deg, #ffffff 0%, #fff8ed 100%);
  border-color: #f1cf94;
}
.po-head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.po-badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(10, 92, 64, 0.08);
  font-size: 1.35rem;
}
.po-title {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 800;
  line-height: 1.3;
}
.po-lead {
  margin: 4px 0 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: #475a50;
}
.po-points {
  display: grid;
  gap: 6px;
  margin: 12px 0 0;
  padding: 0 0 0 18px;
  font-size: 0.86rem;
  line-height: 1.45;
  color: #31463c;
}
.po-hadir {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fff8ed;
  border: 1px solid #f1cf94;
  font-size: 0.85rem;
  line-height: 1.45;
  color: #7c3a06;
}
.po-error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  font-size: 0.86rem;
  color: #b42318;
}
.po-link {
  margin-left: 6px;
  font-weight: 700;
  color: #0a5c40;
}
.po :deep(.hc) {
  margin-top: 14px;
}
.po-skip {
  width: 100%;
  min-height: 48px;
  margin-top: 8px;
  border: 1.5px solid rgba(10, 92, 64, 0.28);
  border-radius: 14px;
  background: #fff;
  font: inherit;
  font-weight: 700;
  color: #0a5c40;
  cursor: pointer;
}
.po-skip:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
</style>
