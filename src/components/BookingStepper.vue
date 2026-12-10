<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import { STEP_LABELS } from '@/stores/bookingFlow'

defineProps<{ current: number }>()
</script>

<template>
  <ol class="stepper" aria-label="Booking steps">
    <li v-for="(label, i) in STEP_LABELS" :key="label"
      :class="{ done: i + 1 < current, current: i + 1 === current, confirm: i + 1 === 5 }"
      :aria-current="i + 1 === current ? 'step' : undefined">
      <span class="num"><Check v-if="i + 1 < current" :size="14" /><template v-else>{{ String(i + 1).padStart(2, '0') }}</template></span>
      <strong>{{ label }}</strong>
    </li>
  </ol>
</template>

<style scoped>
.stepper { list-style: none; margin: 0 0 24px; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
li { display: flex; align-items: center; gap: 10px; padding: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; color: var(--muted); }
.num { min-width: 34px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--blue-50); color: var(--blue-600); font-size: 12px; font-weight: 700; }
li strong { font-size: 14px; }
li.done .num { background: var(--blue-600); color: #fff; }
li.current { color: var(--ink); border-color: var(--blue-600); }
li.current .num { background: var(--blue-600); color: #fff; }
li.confirm.current { background: var(--teal-50); border-color: var(--teal-600); }
li.confirm.current .num { background: var(--teal-600); }
@media (max-width: 900px) { .stepper { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 560px) { .stepper { grid-template-columns: repeat(2, 1fr); } }
</style>
