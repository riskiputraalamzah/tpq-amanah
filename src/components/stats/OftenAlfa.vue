<template>
  <!-- Santri who were alfa more than the limit this month, with the wali to contact. "Hubungi wali" opens WhatsApp on
       this phone with a message ready: nothing is sent by the app. -->
  <ul class="oa">
    <li v-for="a in shown" :key="a.santriId" class="oa-row">
      <span class="oa-n">{{ a.alfa }}×</span>
      <span class="oa-main"><strong>{{ a.name }}</strong><small>{{ levelName(a.classId) }} · alfa bulan ini</small></span>
      <span class="oa-act">
        <a v-for="w in a.wali || []" :key="w.phone" class="oa-btn" :href="href(a, w)" target="_blank" rel="noopener" :aria-label="`Hubungi wali ${a.name} (${relation(w)}) lewat WhatsApp`">
          {{ a.wali.length > 1 ? `WA ${relation(w)}` : 'Hubungi wali' }}
        </a>
        <router-link v-if="!a.wali?.length" class="oa-btn is-plain" :to="{ path: '/dashboard/wali-santri', query: { santri: a.santriId } }">Tautkan wali</router-link>
      </span>
    </li>
    <li v-if="items.length > shown.length"><button type="button" class="oa-more" @click="all = true">Tampilkan {{ items.length - shown.length }} lainnya</button></li>
  </ul>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RELATIONS } from '@/utils/santriProfile'

const props = defineProps({
  items: { type: Array, required: true }, // [{ santriId, name, classId, alfa, wali: [{ phone, relation }] }]
  monthName: { type: String, default: 'ini' },
})
const all = ref(false)
const shown = computed(() => (all.value || props.items.length <= 7 ? props.items : props.items.slice(0, 6)))
const levelName = (id) => (String(id) === '7' ? 'Marhalah' : id ? `Jilid ${id}` : 'Tanpa jilid')
const relation = (w) => RELATIONS.find((r) => r.value === w.relation)?.label || 'Wali'
const href = (a, w) =>
  `https://wa.me/${String(w.phone || '').replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(
    `Assalamu'alaikum Bapak/Ibu, wali dari ananda ${a.name}.\n\nBulan ${props.monthName} ini ananda tercatat ${a.alfa} kali tidak hadir tanpa keterangan di TPQ Amanah. Semoga ananda dan keluarga sehat. Bila ada kendala, mohon kabarnya ya, supaya bisa kami bantu.\n\nJazakumullahu khairan.`,
  )}`
</script>

<style scoped>
.oa {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.oa-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 10px 0;
}
.oa-row + .oa-row {
  border-top: 1px solid rgba(11, 59, 42, 0.07);
}
.oa-n {
  flex: none;
  display: grid;
  place-items: center;
  min-width: 42px;
  height: 34px;
  border-radius: 10px;
  background: #fef3c7;
  font-weight: 800;
  color: #7c3a0d;
  font-variant-numeric: tabular-nums;
}
.oa-main {
  flex: 1 1 130px;
  min-width: 0;
}
.oa-main strong,
.oa-main small {
  display: block;
  overflow-wrap: anywhere;
}
.oa-main small {
  font-size: 0.86rem;
  color: #5b6b62;
}
.oa-act {
  display: flex;
  gap: 6px;
}
.oa-btn {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  background: #128c4b;
  font-size: 0.88rem;
  font-weight: 700;
  color: #fff;
  text-decoration: none;
}
.oa-btn.is-plain {
  background: #fff;
  border: 1px solid rgba(11, 59, 42, 0.22);
  color: #0b3b2a;
}
.oa-more {
  width: 100%;
  min-height: 44px;
  border: 1px dashed rgba(10, 92, 64, 0.35);
  border-radius: 12px;
  background: transparent;
  font: inherit;
  font-weight: 700;
  color: #0a5c40;
  cursor: pointer;
}
.oa-btn:focus-visible,
.oa-more:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
</style>
