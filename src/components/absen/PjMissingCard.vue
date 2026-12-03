<template>
  <!-- A sesi going on without a PJ Absen, or whose PJ is absent (backend absen_pj_service.js missingToday): become PJ,
       or let the WA bot remind the teachers of that sesi (absen_pj_reminder_service.js). -->
  <div class="pm" role="status">
    <div class="pm-head">
      <span class="pm-ico" aria-hidden="true"><LineIcon name="users" :size="18" :stroke="2.4" /></span>
      <p>
        <strong>{{ item.absentPj ? `PJ Absen sesi ${item.sesi} perlu diganti` : `Sesi ${item.sesi} belum punya PJ Absen` }}</strong>
        <small v-if="item.absentPj">{{ item.absentPj.name }} tercatat {{ item.absentPj.word }}</small>
        <small v-if="last">Sudah diingatkan {{ last.clock }} {{ last.auto ? 'otomatis' : `oleh ${last.byName}` }}</small>
      </p>
    </div>
    <div class="pm-actions">
      <router-link v-if="canBePj" :to="to" class="pm-btn is-main">{{ item.absentPj ? 'Ambil alih PJ' : 'Jadi PJ' }}</router-link>
      <router-link v-else-if="admin" :to="to" class="pm-btn">Buka absen</router-link>
      <button type="button" class="pm-btn" :class="{ 'is-main': !canBePj }" :disabled="busy" @click="remind">{{ busy ? 'Memeriksa…' : 'Ingatkan guru lewat WA' }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '@/services/api'
import LineIcon from '@/components/LineIcon.vue'
import { useDialog } from '@/composables/useDialog'
import { useToast } from '@/composables/useToast'

const props = defineProps({
  item: { type: Object, required: true }, // { date, slot, sesi, absentPj?, reminded? }
  canBePj: { type: Boolean, default: false },
  admin: { type: Boolean, default: false },
})
const emit = defineEmits(['changed'])
const { ask } = useDialog()
const toast = useToast()
const busy = ref(false)
const sent = ref(null)
const last = computed(() => sent.value || props.item.reminded || null)
const to = computed(() => `/dashboard/absen-santri?date=${props.item.date}&slot=${props.item.slot}`)

async function remind() {
  if (busy.value) return
  busy.value = true
  try {
    const { data: p } = await api.get('/santri-presence/pj/remind', { params: { slot: props.item.slot }, cache: false })
    if (p.last) sent.value = p.last
    if (p.waitMinutes) {
      toast.info(`Guru sudah diingatkan pukul ${p.last.clock}. Bisa lagi ${p.waitMinutes} menit lagi.`)
      return
    }
    const others = [
      { label: 'Tidak dikirimi (tidak hadir)', items: p.absent },
      { label: 'WA belum aktif, hubungi langsung', items: p.unreachable },
    ]
    if (!p.to.length) {
      await ask({ title: 'Tidak ada yang bisa diingatkan', message: `Guru sesi ${p.sesi} tidak ada yang bisa dihubungi lewat WA.`, groups: others, confirmText: 'Mengerti', cancelText: 'Tutup' })
      return
    }
    const ok = await ask({
      title: `Ingatkan ${p.to.length} guru sesi ${p.sesi}?`,
      message: p.kind === 'hadir' ? 'WA bot TPQ mengirim pengingat ke guru yang tercatat hadir.' : 'Belum ada guru sesi ini yang tercatat hadir, jadi pengingat dikirim ke yang belum absen.',
      groups: [{ label: 'Dikirim ke', items: p.to }, ...others],
      confirmText: 'Kirim pengingat',
    })
    if (!ok) return
    const { data } = await api.post('/santri-presence/pj/remind', { slot: props.item.slot }, { background: true })
    sent.value = data.last
    toast.success(`Pengingat masuk antrean WA bot: ${data.sent.join(', ')}`)
  } catch (err) {
    const data = err.response?.data || {}
    if (data.code === 'PJ_EXISTS') {
      toast.success(`Sesi ${props.item.sesi} sudah punya PJ Absen.`)
      emit('changed')
    } else toast.error(data.error || 'Pengingat belum terkirim. Coba lagi.')
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.pm { display: grid; gap: 10px; padding: 12px; border: 1.5px solid #f1cf94; border-radius: 14px; background: #fff8ed; color: #0b3b2a; }
.pm-head { display: flex; align-items: center; gap: 10px; }
.pm-ico { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: #b45309; color: #fff; }
.pm-head p { margin: 0; display: grid; gap: 1px; min-width: 0; }
.pm-head strong { font-size: 0.95rem; line-height: 1.35; }
.pm-head small { color: #7c3a06; font-size: 0.82rem; }
.pm-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.pm-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 6px 12px; border: 1.5px solid rgba(10, 92, 64, 0.3); border-radius: 12px; background: #fff; color: #0a5c40; font: inherit; font-size: 0.9rem; font-weight: 700; text-align: center; text-decoration: none; cursor: pointer; }
.pm-btn.is-main { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.pm-btn:disabled { opacity: 0.6; cursor: default; }
.pm-btn:focus-visible { outline: 3px solid #b45309; outline-offset: 2px; }
</style>
