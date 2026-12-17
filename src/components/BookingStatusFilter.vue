<script setup lang="ts">
import { bookingLabels } from '@/services/bookingRules'

const status = defineModel<string>({ required: true })
</script>

<template>
  <label class="field">
    <span>Booking status</span>
    <select v-model="status" class="control">
      <option value="">All statuses</option>
      <option v-for="(label, value) in bookingLabels" :key="value" :value="value">{{ label }}</option>
    </select>
  </label>
</template>
