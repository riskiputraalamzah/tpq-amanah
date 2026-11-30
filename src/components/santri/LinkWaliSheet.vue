<template>
  <!-- The admin / the jilid's teacher links a parent's WhatsApp number to a santri (POST /wali/admin/guardians).
       The number is shown back, with the children it already belongs to, before anything is saved. -->
  <Teleport to="body">
    <div class="lw-overlay" @click.self="emit('close')" @keydown.esc="emit('close')">
      <form class="lw" role="dialog" aria-modal="true" aria-labelledby="lw-title" @submit.prevent="submit">
        <header class="lw-head">
          <div>
            <h2 id="lw-title">Tautkan nomor WA wali</h2>
            <p>{{ santri.name }}</p>
          </div>
          <button type="button" class="lw-x" aria-label="Tutup" @click="emit('close')">✕</button>
        </header>

        <label class="lw-label" for="lw-phone">Nomor WhatsApp wali</label>
        <input id="lw-phone" v-model="phone" class="lw-input" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="Contoh: 0812 3456 7890" required />

        <fieldset class="lw-relations">
          <legend class="lw-label">Pemilik nomor ini adalah … ananda</legend>
          <label v-for="o in RELATIONS" :key="o.value" :class="{ 'is-on': relation === o.value }">
            <input v-model="relation" type="radio" name="lw-relation" :value="o.value" />
            {{ o.label }}
          </label>
        </fieldset>

        <label class="lw-label" for="lw-name">Nama wali <small>(boleh dikosongkan)</small></label>
        <input id="lw-name" v-model="name" class="lw-input" maxlength="80" autocomplete="off" placeholder="Contoh: Bu Rina" />

        <p class="lw-warn">
          Pemilik nomor ini akan <strong>bisa melihat data ananda</strong> dan menerima kabarnya. Ia dikabari lewat WA bot TPQ 2 menit lagi.
        </p>
        <p v-if="error" class="lw-error" role="alert">{{ error }}</p>

        <button type="submit" class="lw-save" :disabled="busy || !ready">{{ busy ? 'Memeriksa…' : 'Periksa & tautkan' }}</button>
      </form>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '@/services/api'
import { useDialog } from '@/composables/useDialog'
import { useToast } from '@/composables/useToast'
import { RELATIONS, displayPhone } from '@/utils/santriProfile'

const props = defineProps({
  santri: { type: Object, required: true }, // { santriId, name }
})
const emit = defineEmits(['close', 'linked'])
const { ask } = useDialog()
const toast = useToast()

const phone = ref('')
const relation = ref('')
const name = ref('')
const busy = ref(false)
const error = ref('')
const digits = computed(() => phone.value.replace(/\D/g, ''))
const ready = computed(() => digits.value.length >= 9 && !!relation.value)
const labelOf = (v) => RELATIONS.find((r) => r.value === v)?.label || 'Wali'

async function submit() {
  if (!ready.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { data: found } = await api.post('/wali/admin/guardians/check', { phone: phone.value })
    const others = found.children.filter((c) => c.santriId !== props.santri.santriId)
    const ok = await ask({
      title: `${displayPhone(found.phone)} sudah benar?`,
      message: [
        `Nomor ini akan menjadi ${labelOf(relation.value)} dari ${props.santri.name}.`,
        found.name ? `Akun wali atas nama ${found.name}.` : '',
        others.length ? `Nomor ini juga wali dari: ${others.map((c) => c.name).join(', ')}.` : 'Nomor ini belum menjadi wali santri mana pun.',
      ].filter(Boolean).join(' '),
      confirmText: 'Ya, tautkan',
      cancelText: 'Periksa lagi',
    })
    if (!ok) return
    const { data } = await api.post('/wali/admin/guardians', { santriId: props.santri.santriId, phone: phone.value, relation: relation.value, name: name.value })
    toast.success(`${displayPhone(data.phone)} tertaut dengan ${data.santriName}. WA pemberitahuan masuk antrean.`)
    emit('linked', data)
    emit('close')
  } catch (err) {
    error.value = err.response?.data?.error || 'Belum tertaut. Coba lagi.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.lw-overlay { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: flex-end; justify-content: center; background: rgba(3, 41, 29, 0.55); }
.lw { display: grid; gap: 8px; width: 100%; max-width: 480px; max-height: 92dvh; overflow-y: auto; padding: 18px 16px calc(18px + env(safe-area-inset-bottom)); border-radius: 22px 22px 0 0; background: #fbf9f3; color: #0b3b2a; text-align: left; }
.lw-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.lw-head h2 { margin: 0; font-size: 1.15rem; font-weight: 700; }
.lw-head p { margin: 2px 0 0; color: #475a50; font-weight: 700; }
.lw-x { flex: none; width: 44px; height: 44px; border: 1px solid rgba(11, 59, 42, 0.15); border-radius: 12px; background: #fff; color: #0b3b2a; font-size: 1.05rem; cursor: pointer; }
.lw-label { margin-top: 6px; font-size: 0.88rem; font-weight: 700; }
.lw-label small { color: #5b6b62; font-weight: 400; }
.lw-input { width: 100%; min-height: 48px; padding: 10px 12px; border: 1px solid rgba(11, 59, 42, 0.22); border-radius: 12px; background: #fff; font-size: 1rem; }
.lw-relations { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0; padding: 0; border: 0; }
.lw-relations legend { padding: 0; margin-bottom: 6px; }
.lw-relations label { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; border: 1.5px solid rgba(11, 59, 42, 0.18); border-radius: 12px; background: #fff; font-weight: 700; cursor: pointer; }
.lw-relations label.is-on { border-color: #0a5c40; background: #e3f1ea; }
.lw-relations input { width: 18px; height: 18px; accent-color: #0a5c40; }
.lw-warn { margin: 4px 0 0; padding: 10px 12px; border: 1px solid #f4c95d; border-radius: 12px; background: #fffaeb; color: #7c3a0d; font-size: 0.86rem; line-height: 1.5; }
.lw-error { margin: 0; color: #8e1b12; font-size: 0.88rem; }
.lw-save { min-height: 52px; margin-top: 6px; border: 0; border-radius: 14px; background: #0a5c40; color: #fff; font-size: 1rem; font-weight: 700; cursor: pointer; }
.lw-save:disabled { opacity: 0.5; cursor: default; }
@media (min-width: 640px) {
  .lw-overlay { align-items: center; padding: 20px; }
  .lw { border-radius: 22px; }
}
</style>
