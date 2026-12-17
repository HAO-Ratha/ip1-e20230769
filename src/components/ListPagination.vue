<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ page: number; limit: number; total: number }>()
defineEmits<{ change: [page: number] }>()
const last = computed(() => Math.max(1, Math.ceil(props.total / props.limit)))
</script>

<template>
  <nav v-if="last > 1 || page > 1" class="pagination" aria-label="Pagination">
    <button class="btn" type="button" :disabled="page <= 1" @click="$emit('change', Math.min(page - 1, last))">Previous</button>
    <span aria-live="polite">Page {{ page }} of {{ last }}</span>
    <button class="btn" type="button" :disabled="page >= last" @click="$emit('change', page + 1)">Next</button>
  </nav>
</template>

<style scoped>
.pagination { display: flex; justify-content: center; align-items: center; gap: 12px; margin-block: 16px; }
</style>
