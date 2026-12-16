<script setup lang="ts">
defineProps<{ current: number }>()

const steps = ['Room', 'Date & time', 'Review', 'Confirmed']
</script>

<template>
  <ol class="stepper" aria-label="Booking steps">
    <li v-for="(label, index) in steps" :key="label" :aria-current="index + 1 === current ? 'step' : undefined">
      {{ index + 1 }}. {{ label }}
    </li>
  </ol>
</template>

<style scoped>
.stepper { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; list-style: none; margin: 0; padding: 0; }
li { background: var(--bg); color: var(--muted); border-radius: 999px; padding: 4px 10px; white-space: nowrap; font-size: 12px; }
li[aria-current] { background: var(--navy-700); color: white; font-weight: 600; }
@media (max-width: 600px) {
  .stepper { gap: 3px; }
  li { padding-inline: 7px; font-size: 11px; }
}
</style>
