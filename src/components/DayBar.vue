<script setup lang="ts">
import { DAY_END, DAY_START, toMinutes } from '@/utils/time'

defineProps<{ busy: { start: string; end: string }[]; want: { start: string; end: string } }>()
const SPAN = DAY_END - DAY_START
const style = (s: string, e: string) => ({
  left: `${((toMinutes(s) - DAY_START) / SPAN) * 100}%`,
  width: `${((toMinutes(e) - toMinutes(s)) / SPAN) * 100}%`,
})
</script>

<template>
  <div class="bar" role="img" :aria-label="`Day from 08:00 to 18:00. Requested ${want.start} to ${want.end}.`">
    <i v-for="(b, i) in busy" :key="i" class="busy" :style="style(b.start, b.end)" />
    <i class="want" :style="style(want.start, want.end)" />
    <small class="l">08</small><small class="r">18</small>
  </div>
</template>

<style scoped>
.bar { position: relative; height: 14px; background: var(--bg); border: 1px solid var(--line); border-radius: 7px; margin-bottom: 14px; }
i { position: absolute; top: 0; bottom: 0; border-radius: 6px; }
.busy { background: #b9c6e3; }
.want { background: rgba(15, 157, 138, .35); border: 2px solid var(--teal-600); top: -3px; bottom: -3px; }
small { position: absolute; top: 15px; font-size: 11px; color: var(--muted); }
.l { left: 0; } .r { right: 0; }
</style>
