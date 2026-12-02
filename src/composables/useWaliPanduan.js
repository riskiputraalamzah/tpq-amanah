// What is new in Panduan for this parent: only the releases for the wali that concern their children (the tags come
// from /wali/panduan, asked only when such a release is waiting), not seen on this phone nor on their account.
//   me: the useWaliResource of /wali/me; always: ask the tags anyway (the Panduan page itself)
import { ref, computed } from 'vue'
import api from '@/services/api'
import { useWaliResource } from '@/composables/useWaliResource'
import { WALI_KEYS, waliFetch } from '@/utils/waliData'
import { newsFor, readSeen, markReleasesSeen } from '@/content/panduan'

export function useWaliPanduan(me, { always = false } = {}) {
  const localSeen = ref(readSeen('wali'))
  const seen = computed(() => [...localSeen.value, ...(me.data.value?.wali?.panduanSeen || [])])
  const asks = computed(() => !!me.data.value && (always || newsFor('wali', { seen: seen.value }).some((r) => r.when?.wali)))
  const tagsRes = useWaliResource(() => WALI_KEYS.panduan, () => waliFetch.panduan(), { enabled: () => asks.value })
  // not known (yet): only what concerns every parent
  const tags = computed(() => tagsRes.data.value?.tags || [])
  const news = computed(() => (me.data.value ? newsFor('wali', { tags: tags.value, seen: seen.value }) : []))

  // on this phone at once; on the account in the background (a failure: told again on another phone, nothing else)
  function markSeen(ids = news.value.map((r) => r.id)) {
    const fresh = ids.filter((id) => !seen.value.includes(id))
    if (!fresh.length) return
    markReleasesSeen('wali', fresh)
    localSeen.value = [...localSeen.value, ...fresh]
    api.put('/wali/panduan/seen', { ids: fresh }, { background: true }).catch(() => {})
  }
  return { news, tags, seen, markSeen }
}
