// The two acts of PJ Absen, shared by every place that has the hold button (PjOpenCard, PjDock, PjTakeoverSheet):
// opening a sesi (or joining it as a helper) and taking the task over. The full-screen effect (PjHoldFx) says how it went;
// the celebration comes only after the server said yes.
import { ref } from 'vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { usePjFx } from '@/composables/usePjFx'

export function usePjActions() {
  const fx = usePjFx()
  const auth = useAuthStore()
  const busy = ref(false)
  const error = ref('')
  const errorCode = ref('')

  async function act(waiting, request, celebrate, fallback) {
    if (busy.value) return { ok: false }
    busy.value = true
    error.value = ''
    errorCode.value = ''
    fx.waiting(waiting)
    try {
      const { data } = await request()
      fx.win(celebrate(data, auth.user?.displayName || ''))
      return { ok: true, data }
    } catch (err) {
      const data = err.response?.data || {}
      errorCode.value = data.code || ''
      error.value = data.error || fallback
      fx.fail(error.value)
      return { ok: false, refusal: data }
    } finally {
      busy.value = false
    }
  }

  // the hold is the confirmation of being here now: also for the teacher's own attendance
  const openSesi = ({ date, slot, slotLabel, joining = false }) =>
    act(
      joining ? 'Mencatat kehadiran…' : 'Membuka absen…',
      () => api.post('/santri-presence/pj/open', { date, slot, confirmHadir: true }),
      (data, name) => {
        const pj = data.role === 'pj'
        return {
          seal: pj,
          slotLabel,
          headline: pj ? `Selamat bertugas${name ? `, ${name}` : ''}` : 'Siap membantu!',
          detail: pj
            ? `Antum PJ Absen sesi ${slotLabel} hari ini. Silakan absen santri saat doa pembuka.`
            : `Kehadiran Antum tercatat. PJ sesi ini ${data.pj?.guruName || ''}.`,
        }
      },
      'Absen belum bisa dibuka. Coba lagi.',
    )

  const takeOver = ({ date, slot, slotLabel, reason }) =>
    act(
      'Memindahkan tugas…',
      () => api.post('/santri-presence/pj/takeover', { date, slot, reason: reason.trim(), confirmHadir: true }),
      (data, name) => ({
        seal: true,
        slotLabel,
        headline: `Amanah diterima${name ? `, ${name}` : ''}`,
        detail: `Antum sekarang PJ Absen sesi ${slotLabel}.${data?.pjAlfa?.length ? ' Periksa lagi santri yang alfa.' : ''}`,
      }),
      'Belum bisa mengambil alih. Coba lagi.',
    )

  // the page must be read again when the refusal says its state is an old one
  const isStale = (refusal) => refusal?.code === 'PJ_GURU_ONLY' || !!refusal?.notOpenYet

  return { busy, error, errorCode, fx, openSesi, takeOver, isStale }
}
