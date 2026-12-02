// The app's one background sender for single WhatsApp messages (utils/waBackground.js). Its state lives outside the
// pages, so closing the pop-up or leaving the page neither stops nor loses anything.
//
//   const wa = useWaBackground()
//   wa.send({ key, label, request: () => api.post(url, body, { background: true }).then((r) => r.data) })
//   wa.of(key) -> { state: sending | queued | sent | failed | waiting | unknown, text }
//   `background: true` on the request: the pop-up is not held open for it (utils/draftGuard.js)
import { reactive } from 'vue'
import api from '@/services/api'
import { useToast } from '@/composables/useToast'
import { createWaBackground } from '@/utils/waBackground'

let instance = null

// a hidden tab asks nothing; it looks again when it is shown
const untilVisible = () =>
  new Promise((resolve) => {
    if (document.visibilityState === 'visible') return resolve()
    const onShow = () => {
      if (document.visibilityState !== 'visible') return
      document.removeEventListener('visibilitychange', onShow)
      resolve()
    }
    document.addEventListener('visibilitychange', onShow)
  })

export function useWaBackground() {
  instance ||= createWaBackground({
    jobs: reactive({}),
    toast: useToast(),
    readJob: (id) => api.get(`/wa-reminders/test/${id}`, { cache: false }).then((r) => r.data),
    untilVisible,
  })
  return instance
}
