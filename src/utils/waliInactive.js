import { ref, onUnmounted } from 'vue'
import { WALI_KEYS } from '@/utils/waliData'
import { peek, subscribe } from '@/utils/waliCache'

// Is this child set nonaktif? Read from the /wali/me list already in the cache (no request of its own). When the
// list is not there yet the buttons show; the server still refuses (backend routes/wali.js requireWaliActive).
export const isInactive = (me, santriId) => !!(me?.santri || []).find((s) => s.santriId === santriId)?.inactive

export function useChildInactive(santriId) {
  const inactive = ref(isInactive(peek(WALI_KEYS.me)?.data, santriId))
  const stop = subscribe(WALI_KEYS.me, (ev) => {
    if (ev.type === 'data') inactive.value = isInactive(ev.data, santriId)
  })
  onUnmounted(stop)
  return inactive
}
