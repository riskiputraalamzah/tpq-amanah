<template>
  <!-- Tes mengaji & catatan materi non-jilid dari KBM tersimpan -->
  <div class="kt-view" :data-unsaved="kps.pendingCount.value ? '1' : null">
    <router-link :to="back" class="ktv-back">‹ Kembali ke KBM</router-link>
    <PageSkeleton v-if="loading" :rows="5" label="Memuat catatan mengaji" />
    <p v-else-if="loadError" class="ktv-note is-danger" role="alert">{{ loadError }}</p>

    <template v-else>
      <header class="ktv-head">
        <h1>Catatan Mengaji &amp; Materi</h1>
        <p>{{ dayText }} · Sesi {{ slotName }} · {{ levelName(level) }}</p>
        <strong v-if="students.length">{{ tested }} dari {{ students.length }} santri hadir sudah dicatat</strong>
      </header>

      <div v-if="canTest" class="ktv-focus" role="group" aria-label="Fokus kegiatan sesi ini">
        <button v-if="String(level) !== '7'" type="button" :aria-pressed="focus === 'jilid'" @click="setFocus('jilid')">Mengaji Jilid</button>
        <button type="button" :aria-pressed="focus === 'quran'" @click="setFocus('quran')">Tadarrus / Al-Qur'an</button>
        <button type="button" :aria-pressed="focus === 'materi'" @click="setFocus('materi')">Hafalan &amp; Materi</button>
      </div>

      <div v-if="canTest && focus === 'jilid'" class="ktv-mode" role="group" aria-label="Cara tes jilid">
        <button type="button" :aria-pressed="mode === 'satu'" @click="mode = 'satu'">Tes satu-satu</button>
        <button type="button" :aria-pressed="mode === 'drill'" @click="mode = 'drill'">Drill bersama</button>
      </div>
      <div v-else-if="canTest && focus === 'quran'" class="ktv-mode" role="group" aria-label="Cara tadarrus Al-Qur'an">
        <button type="button" :aria-pressed="mode === 'satu'" @click="mode = 'satu'">Tes satu-satu</button>
        <button type="button" :aria-pressed="mode === 'materi'" @click="mode = 'materi'">Tadarrus bersama</button>
      </div>

      <p v-if="!students.length" class="ktv-note">Belum ada santri yang tercatat hadir di KBM ini.</p>
      <p v-else-if="ready && !kps.day.value.canEdit" class="ktv-note is-warn">Catatan tidak bisa diubah: {{ kps.day.value.reason || 'waktu pengisian sudah lewat' }}</p>
      <p v-else-if="(focus === 'jilid' || focus === 'quran') && mode === 'satu'" class="ktv-note">Ketuk <strong>Lanjut</strong> atau <strong>Ulang</strong>: langsung tersimpan. Nilai, catatan, atau materi lain lewat ikon pensil.</p>

      <p v-if="kps.state.value === 'error'" class="ktv-note is-danger" role="status">Belum tersimpan ({{ kps.pendingCount.value }}), dicoba lagi otomatis.</p>
      <p v-else-if="kps.error.value" class="ktv-note is-danger" role="alert">{{ kps.error.value }}</p>

      <KpsDrill
        v-if="canTest && focus === 'jilid'"
        v-show="mode === 'drill'"
        :students="students"
        :kps="kps"
        :level="level"
        force-base="jilid"
      />

      <KpsMateri
        v-if="canTest && (focus === 'materi' || (focus === 'quran' && mode === 'materi'))"
        :key="`ktv-materi-${focus}`"
        :students="students"
        :kps="kps"
        :default-topic="focus === 'quran' ? `Tadarrus Al-Qur'an` : (session?.journal?.material || '')"
        :default-category="focus === 'quran' ? 'tadarrus' : ''"
      />

      <ul v-show="!canTest || ((focus === 'jilid' || focus === 'quran') && mode === 'satu')" class="ktv-list">
        <li v-for="s in students" :key="s.id">
          <strong>{{ s.name }}</strong>
          <KpsRow
            v-if="canTest"
            :santri="s"
            :kps="kps"
            :active-kind="focus === 'quran' ? 'quran' : 'jilid'"
            hide-title
            @open="openSheet"
          />
          <span v-else class="ktv-done">{{ summary(s) }}</span>
        </li>
      </ul>

      <router-link :to="`/dashboard/kbm/${sessionId}/jurnal`" class="ktv-next">Lanjut ke Jurnal ›</router-link>
    </template>

    <KpsTestSheet
      :open="sheet.open"
      :santri="sheet.santri"
      :start-kind="sheet.kind"
      :hadir="true"
      :kps="kps"
      :my-name="myName"
      @close="sheet.open = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, onBeforeRouteLeave } from 'vue-router'
import api from '@/services/api'
import PageSkeleton from '@/components/PageSkeleton.vue'
import KpsRow from '@/components/kps/KpsRow.vue'
import KpsTestSheet from '@/components/kps/KpsTestSheet.vue'
import KpsDrill from '@/components/kps/KpsDrill.vue'
import KpsMateri from '@/components/kps/KpsMateri.vue'
import { useKpsDay } from '@/composables/useKpsDay'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { sessionDateString, kbmDayLink } from '@/utils/journalState'
import { normalizeSlotId } from '@/utils/sessionSlot'
import { dayLabel, placeText, nextText, SESI } from '@/utils/kps'

const route = useRoute()
const sessionId = String(route.params.id)
const { error: showError } = useToast()
const authStore = useAuthStore()
const myName = computed(() => authStore.user?.displayName || '')
const kps = useKpsDay({ onRefused: (msg) => showError(msg), extra: { markHadir: true } })

const loading = ref(true)
const loadError = ref('')
const session = ref(null)
const sheet = ref({ open: false, santri: null, kind: '' })
const focus = ref('jilid') // 'jilid' | 'quran' | 'materi'
const mode = ref('satu') // 'satu' | 'drill' | 'materi'
const date = computed(() => sessionDateString(session.value?.date))
const slot = computed(() => normalizeSlotId(session.value?.sessionSlotId))
const slotName = computed(() => SESI[slot.value] || '')
const level = computed(() => String(session.value?.levelId || session.value?.classId || ''))
const levelName = (id) => (String(id) === '7' ? 'Marhalah' : id ? `Jilid ${id}` : '')
const dayText = computed(() => dayLabel(date.value))
const back = computed(() => kbmDayLink(session.value?.date))
const students = computed(() =>
  (session.value?.studentAttendances || [])
    .filter((x) => ['hadir', 'present'].includes(String(x.status || '').toLowerCase()))
    .map((x) => ({ id: x.santriId, name: x.name || '', classId: String(x.titipFrom || level.value) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'id')),
)
const ready = computed(() => !!kps.day.value && kps.day.value.date === date.value && kps.day.value.slot === slot.value)
const canTest = computed(() => !!students.value.length && ready.value && !!kps.day.value.canEdit)
const testsOf = (id) => (ready.value ? Object.values(kps.day.value.tests[id] || {}) : [])
const tested = computed(() => students.value.filter((s) => testsOf(s.id).length).length)
const summary = (s) =>
  testsOf(s.id)
    .map((t) => `${placeText(t.kind, t)} · ${t.kind === 'materi' ? nextText(t) : t.result === 'lanjut' ? 'Lanjut' : 'Ulang'}`)
    .join(', ') || 'Belum dicatat'
const openSheet = (santri, kind = '') => (sheet.value = { open: true, santri, kind: kind || '' })

function setFocus(next) {
  focus.value = next
  if (next === 'jilid') mode.value = 'satu'
  else if (next === 'quran') mode.value = String(level.value) === '7' ? 'satu' : 'materi'
  else mode.value = 'materi'
}

onMounted(async () => {
  try {
    session.value = (await api.get(`/teaching_sessions/${sessionId}`, { cache: false })).data
    focus.value = String(level.value) === '7' ? 'quran' : 'jilid'
    if (students.value.length) await kps.load({ date: date.value, slot: slot.value, ids: students.value.map((s) => s.id) })
  } catch (err) {
    loadError.value = err.response?.data?.error || 'KBM belum bisa dimuat.'
  } finally {
    loading.value = false
  }
})
onBeforeRouteLeave(async () => {
  await kps.flush()
  return true
})
onBeforeUnmount(() => kps.stop())
</script>

<style scoped>
.kt-view { display: grid; gap: 12px; max-width: 1080px; margin: 0 auto; padding-bottom: 24px; }
.kt-view > * { min-width: 0; }
.ktv-back { display: flex; align-items: center; min-height: 44px; color: #0a5c40; font-weight: 700; text-decoration: none; }
.ktv-head h1 { margin: 0; font-size: 1.5rem; font-weight: 700; color: #0b3b2a; }
.ktv-head p { margin: 2px 0 6px; color: #475a50; }
.ktv-head strong { color: #0a5c40; font-size: 0.92rem; }
.ktv-note { margin: 0; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.14); border-radius: 12px; background: #fff; color: #475a50; font-size: 0.88rem; line-height: 1.5; }
.ktv-note.is-warn { border-color: #f4c95d; background: #fffaeb; color: #7c3a0d; }
.ktv-note.is-danger { border-color: #f3b4ae; background: #fdeceb; color: #8e1b12; }
.ktv-focus { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 6px; max-width: 560px; }
.ktv-focus button { min-height: 44px; padding: 8px 12px; border-radius: 12px; border: 1.5px solid rgba(11, 59, 42, 0.18); background: #fff; color: #1e3b2f; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
.ktv-focus button[aria-pressed='true'] { border-color: #0a5c40; background: #0a5c40; color: #fff; }
.ktv-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.ktv-mode { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; max-width: 420px; padding: 4px; border-radius: 14px; background: #efe9db; }
.ktv-mode button { min-height: 44px; border: 0; border-radius: 10px; background: transparent; color: #475a50; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
.ktv-mode button[aria-pressed='true'] { background: #fff; color: #0a5c40; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12); }
.ktv-list li { display: grid; align-content: start; gap: 8px; padding: 12px 14px; border: 1px solid rgba(11, 59, 42, 0.12); border-radius: 14px; background: #fff; }
.ktv-list strong { color: #0b3b2a; overflow-wrap: anywhere; }
.ktv-done { color: #5b6b62; font-size: 0.86rem; }
.ktv-next { max-width: 480px; display: flex; align-items: center; justify-content: center; min-height: 50px; border-radius: 14px; background: #0a5c40; color: #fff; font-weight: 700; text-decoration: none; }
</style>
