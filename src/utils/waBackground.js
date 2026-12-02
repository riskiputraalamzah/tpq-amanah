// WhatsApp messages the admin sends to one person (Monitor KBM's reminder, a test message) run in the background:
// the pop-up may be closed and the page left, and the result still comes as a toast. Kept free of Vue and the DOM so
// it can be tested; the app's one instance is composables/useWaBackground.js.
//
// The message is written first (POST, short), then its result is looked up a few times, further and further apart:
// every look is a server run, so this asks 6 times at most instead of every 3 seconds.

export const FOLLOW_MS = [6000, 10000, 20000, 40000, 60000, 60000]

export function createWaBackground({ jobs, toast, readJob, wait = (ms) => new Promise((r) => setTimeout(r, ms)), untilVisible = async () => {} }) {
  const set = (key, state, text) => { jobs[key] = { state, text } }
  const of = (key) => jobs[key] || null
  // being written, or written and not sent yet
  const isBusy = (key) => ['sending', 'queued'].includes(of(key)?.state)

  async function follow(key, id, label, expiredText) {
    for (const ms of FOLLOW_MS) {
      await wait(ms)
      await untilVisible()
      let job
      try {
        job = await readJob(id)
      } catch (err) {
        if ([401, 403, 404].includes(err?.response?.status)) return set(key, 'unknown', 'Sudah masuk antrean WhatsApp.')
        continue // a lost connection: look again later
      }
      if (job.status === 'sent') {
        set(key, 'sent', 'Terkirim ke WhatsApp.')
        toast.success(`${label}: terkirim`)
        return
      }
      if (job.status === 'failed' || job.status === 'expired') {
        const text = job.status === 'expired' ? expiredText : job.error || 'bot tidak bisa mengirim'
        set(key, 'failed', `Gagal: ${text}`)
        toast.error(`${label}: gagal. ${text}`, { duration: 9000 })
        return
      }
    }
    set(key, 'waiting', 'Sudah di antrean, bot belum mengambilnya. Terkirim begitu bot aktif.')
    toast.warning(`${label}: masih di antrean, bot belum mengambilnya. Cek status bot di Pusat WhatsApp.`, { duration: 9000 })
  }

  // request() -> the created job { id }. Answers { ok, data, done } as soon as it is in the queue (done: its result is
  // known), or { ok: false, error }.
  async function send({ key, label, request, expiredText = 'Bot tidak mengambil pesan sampai waktunya habis.' }) {
    if (isBusy(key)) {
      toast.info(`${label} masih diproses.`)
      return { ok: false, busy: true }
    }
    set(key, 'sending', 'Memasukkan ke antrean… Jendela ini boleh ditutup.')
    try {
      const data = await request()
      set(key, 'queued', 'Masuk antrean WhatsApp. Bot mengirimnya sebentar lagi; jendela ini boleh ditutup.')
      toast.success(`${label} masuk antrean WhatsApp. Bot mengirimnya sebentar lagi.`)
      return { ok: true, data, done: follow(key, data.id, label, expiredText) }
    } catch (err) {
      const status = err?.response?.status || 0
      // no answer does not mean it was not written: say where to look instead of inviting a second message
      const error = err?.response?.data?.error || 'Koneksi terputus. Cek Antrean di Pusat WhatsApp sebelum mengirim ulang.'
      set(key, 'failed', error)
      toast[status >= 400 && status < 500 ? 'warning' : 'error'](`${label}: ${error}`, { duration: 9000 })
      return { ok: false, error }
    }
  }

  return { send, of, isBusy }
}
