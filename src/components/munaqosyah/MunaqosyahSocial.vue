<template>
  <section class="mqs" aria-label="Suka dan komentar">
    <div class="mqs-like-row">
      <button
        type="button"
        class="mqs-like"
        :class="{ 'is-on': s.liked }"
        :aria-pressed="s.liked"
        :disabled="liking"
        @click="toggleLike"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" :fill="s.liked ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
        </svg>
        {{ s.liked ? 'Disukai' : 'Suka' }}
        <span class="mqs-count">{{ s.likes }}</span>
      </button>
      <span class="mqs-sub">{{ s.comments.length }} komentar</span>
    </div>

    <form v-if="s.canComment" class="mqs-form" @submit.prevent="send(null)">
      <label for="mqs-text">Tulis komentar sebagai <strong>{{ s.commentAs }}</strong></label>
      <textarea id="mqs-text" v-model="text" maxlength="500" rows="3" placeholder="Contoh: Terima kasih ustadz/ustadzah atas bimbingannya…"></textarea>
      <div class="mqs-form-foot">
        <small>{{ text.length }}/500</small>
        <button type="submit" class="mqs-btn" :disabled="sending || text.trim().length < 2">{{ sending ? 'Mengirim…' : 'Kirim' }}</button>
      </div>
      <p v-if="error" class="mqs-error" role="alert">{{ error }}</p>
    </form>
    <p v-else class="mqs-sub">Komentar ditulis wali lewat link pribadi hasil ananda.</p>

    <p v-if="!s.comments.length" class="mqs-empty">Belum ada komentar.</p>
    <ul class="mqs-list">
      <li v-for="c in s.comments" :key="c.id" class="mqs-thread">
        <div class="mqs-c" :class="{ 'is-staff': c.byStaff }">
          <div class="mqs-c-head">
            <strong>{{ c.name }}</strong>
            <span v-if="c.byStaff" class="mqs-tag">Pengurus TPQ</span>
            <time :datetime="c.createdAt">{{ ago(c.createdAt) }}</time>
          </div>
          <p>{{ c.text }}</p>
          <div class="mqs-c-actions">
            <button v-if="s.canComment" type="button" @click="openReply(c)">Balas</button>
            <button v-if="c.mine" type="button" class="is-danger" @click="remove(c)">Hapus</button>
          </div>
        </div>
        <ul v-if="c.replies.length" class="mqs-replies">
          <li v-for="r in c.replies" :key="r.id" class="mqs-c" :class="{ 'is-staff': r.byStaff }">
            <div class="mqs-c-head">
              <strong>{{ r.name }}</strong>
              <span v-if="r.byStaff" class="mqs-tag">Pengurus TPQ</span>
              <time :datetime="r.createdAt">{{ ago(r.createdAt) }}</time>
            </div>
            <p><span v-if="r.replyToName" class="mqs-to">@{{ r.replyToName }}</span> {{ r.text }}</p>
            <div class="mqs-c-actions">
              <button v-if="r.mine" type="button" class="is-danger" @click="remove(r)">Hapus</button>
            </div>
          </li>
        </ul>
        <form v-if="replyTo === c.id" class="mqs-form mqs-reply" @submit.prevent="send(c.id)">
          <textarea v-model="replyText" maxlength="500" rows="2" :aria-label="`Balas ${c.name}`" placeholder="Tulis balasan…"></textarea>
          <div class="mqs-form-foot">
            <button type="button" class="mqs-link" @click="replyTo = null">Batal</button>
            <button type="submit" class="mqs-btn" :disabled="sending || replyText.trim().length < 2">Kirim</button>
          </div>
        </form>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import api from '@/services/api'
import { useDialog } from '@/composables/useDialog'

const props = defineProps({
  kind: { type: String, required: true }, // k (group link) | s (private link)
  token: { type: String, required: true },
})

const { ask } = useDialog()
const s = reactive({ likes: 0, liked: false, comments: [], canComment: false, commentAs: '' })
const text = ref('')
const replyText = ref('')
const replyTo = ref(null)
const sending = ref(false)
const liking = ref(false)
const error = ref('')

// one random id per browser: one like per device, nothing personal
function deviceId() {
  const KEY = 'tpq.munaqosyah.device'
  let id = localStorage.getItem(KEY)
  if (!id) {
    const bytes = crypto.getRandomValues(new Uint8Array(12))
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(KEY, id)
  }
  return id
}
const base = () => `/munaqosyah/public/${props.kind}/${props.token}`

async function load() {
  try {
    const { data } = await api.get(`${base()}/social`, { cache: false, params: { device: deviceId() } })
    Object.assign(s, data)
  } catch {
    /* the page itself already says what is wrong */
  }
}

// the name a visitor typed once ('' = chose to skip); the teachers see it, the public page never does
const NAME_KEY = 'tpq.munaqosyah.name'
const sendLike = (like) => api.post(`${base()}/like`, { device: deviceId(), like, name: localStorage.getItem(NAME_KEY) || undefined })

async function toggleLike() {
  liking.value = true
  const want = !s.liked
  s.liked = want
  s.likes += want ? 1 : -1
  let unnamed = false
  try {
    const { data } = await sendLike(want)
    const { askName, ...state } = data
    Object.assign(s, state)
    unnamed = !!askName
  } catch {
    s.liked = !want
    s.likes += want ? -1 : 1
  } finally {
    liking.value = false
  }
  // the like is already saved: giving a name is a bonus, asked once
  if (unnamed && localStorage.getItem(NAME_KEY) === null) await askForName()
}

async function askForName() {
  const answer = await ask({
    title: 'Terima kasih sudah menyukai',
    message: 'Boleh tahu siapa yang menyukai? Nama hanya dilihat ustadz/ustadzah, tidak tampil di halaman ini.',
    input: { label: 'Nama Anda (boleh dikosongkan)', placeholder: 'Contoh: Bunda Afif', maxlength: 40 },
    confirmText: 'Simpan',
    cancelText: 'Lewati',
  })
  localStorage.setItem(NAME_KEY, answer || '')
  if (answer && s.liked) await sendLike(true).catch(() => {})
}

function openReply(c) {
  replyTo.value = c.id
  replyText.value = ''
}

async function send(parentId) {
  sending.value = true
  error.value = ''
  try {
    const { data } = await api.post(`/munaqosyah/public/s/${props.token}/comments`, { text: parentId ? replyText.value : text.value, parentId })
    Object.assign(s, data)
    if (parentId) replyTo.value = null
    else text.value = ''
  } catch (err) {
    error.value = err.response?.data?.error || 'Komentar belum terkirim. Coba lagi.'
  } finally {
    sending.value = false
  }
}

async function remove(c) {
  if (!(await ask({ title: 'Hapus komentar?', message: 'Balasan di bawahnya ikut terhapus.', tone: 'danger', confirmText: 'Hapus' }))) return
  try {
    await api.delete(`/munaqosyah/public/s/${props.token}/comments/${c.id}`)
    await load()
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum bisa dihapus.'
  }
}

function ago(iso) {
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (sec < 60) return 'baru saja'
  if (sec < 3600) return `${Math.floor(sec / 60)} menit lalu`
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
}

onMounted(load)
</script>

<style scoped>
.mqs { display: grid; gap: 12px; padding: 16px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 18px; background: #fff; }
.mqs-like-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mqs-like {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid rgba(11, 59, 42, 0.18);
  border-radius: 999px;
  background: #fff;
  color: #0b3b2a;
  font-weight: 700;
  cursor: pointer;
}
.mqs-like.is-on { border-color: #e11d48; background: #fff1f2; color: #be123c; }
.mqs-count { font-variant-numeric: tabular-nums; }
.mqs-sub, .mqs-empty { margin: 0; color: #5b6b62; font-size: 0.86rem; }
.mqs-form { display: grid; gap: 6px; }
.mqs-form label { font-size: 0.86rem; color: #475a50; }
.mqs-form textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgba(11, 59, 42, 0.2);
  border-radius: 12px;
  font: inherit;
  font-size: 1rem;
  resize: vertical;
}
.mqs-form-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mqs-form-foot small { color: #5b6b62; }
.mqs-btn { min-height: 44px; padding: 0 18px; border: 0; border-radius: 12px; background: #0a5c40; color: #fff; font-weight: 700; cursor: pointer; }
.mqs-btn:disabled { opacity: 0.5; cursor: default; }
.mqs-link { border: 0; background: none; color: #0a5c40; font-weight: 700; min-height: 44px; cursor: pointer; }
.mqs-error { margin: 0; color: #8e1b12; font-size: 0.86rem; }
.mqs-list, .mqs-replies { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.mqs-replies { margin: 8px 0 0 16px; padding-left: 10px; border-left: 2px solid #e3f1ea; }
.mqs-c { padding: 10px 12px; border-radius: 14px; background: #f6f5f0; }
.mqs-c.is-staff { background: #e3f1ea; }
.mqs-c-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.mqs-c-head strong { font-size: 0.9rem; }
.mqs-c-head time { margin-left: auto; color: #5b6b62; font-size: 0.75rem; }
.mqs-tag { padding: 1px 8px; border-radius: 999px; background: #0a5c40; color: #fff; font-size: 0.7rem; font-weight: 700; }
.mqs-c p { margin: 4px 0 0; white-space: pre-line; overflow-wrap: anywhere; line-height: 1.5; }
.mqs-to { color: #0a5c40; font-weight: 700; }
.mqs-c-actions { display: flex; gap: 12px; }
.mqs-c-actions button { min-height: 36px; padding: 0; border: 0; background: none; color: #0a5c40; font-weight: 700; font-size: 0.82rem; cursor: pointer; }
.mqs-c-actions button.is-danger { color: #8e1b12; }
.mqs-reply { margin-top: 8px; }
</style>
