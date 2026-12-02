<template>
  <!-- /wali/panduan: the wali portal's guide, only with what concerns this parent's children -->
  <div>
    <router-link v-if="!route.query.topik" to="/wali/akun" class="w-back">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6" /></svg>
      Akun
    </router-link>
    <PageSkeleton v-if="me.loading.value && !me.error.value" :rows="4" label="Memuat panduan" />
    <PanduanGuide v-else :roles="['wali']" own-role="wali" tone="wali" :tags="tags" :children="children" :seen="seen" @seen="markSeen" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PageSkeleton from '@/components/PageSkeleton.vue'
import PanduanGuide from '@/components/panduan/PanduanGuide.vue'
import { useWaliResource } from '@/composables/useWaliResource'
import { useWaliPanduan } from '@/composables/useWaliPanduan'
import { WALI_KEYS, waliFetch } from '@/utils/waliData'

const route = useRoute()
const me = useWaliResource(() => WALI_KEYS.me, () => waliFetch.me())
const { tags, seen, markSeen } = useWaliPanduan(me, { always: true })
const children = computed(() => (me.data.value?.santri || []).map((s) => s.santriId))
</script>
