<script setup lang="ts">
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { formatDate, shiftDate, todayISO } from '@/utils/time'

const props = defineProps<{ modelValue: string; compact?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const move = (d: number) => emit('update:modelValue', shiftDate(props.modelValue, d))
</script>

<template>
  <div class="dn" :class="{ compact }">
    <span v-if="!compact" class="dn-label"><CalendarDays :size="18" />{{ formatDate(modelValue) }}</span>
    <button type="button" class="dn-btn" aria-label="Previous day" @click="move(-1)"><ChevronLeft :size="18" /></button>
    <strong v-if="compact" class="dn-text">{{ formatDate(modelValue) }}</strong>
    <button type="button" class="dn-btn" aria-label="Next day" @click="move(1)"><ChevronRight :size="18" /></button>
    <button v-if="!compact" type="button" class="dn-today" @click="emit('update:modelValue', todayISO())">Today</button>
  </div>
</template>

<style scoped>
.dn { display: inline-flex; align-items: center; gap: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 4px; }
.dn.compact { border: 0; background: transparent; gap: 14px; }
.dn-label { display: flex; align-items: center; gap: 10px; padding: 0 12px; font-weight: 500; }
.dn-text { min-width: 150px; text-align: center; }
.dn-btn { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; border: 1px solid transparent; background: transparent; }
.compact .dn-btn { border-color: var(--line); background: var(--surface); }
.dn-btn:hover { background: var(--bg); }
.dn-today { height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); font-weight: 600; }
@media (max-width: 600px) {
  .dn.compact { gap: 4px; }
  .dn-label { padding-inline: 4px; }
  .dn-text { min-width: 0; }
  .dn-btn { width: 44px; height: 44px; flex: 0 0 44px; }
  .dn-today { min-height: 44px; padding-inline: 8px; }
}
</style>
