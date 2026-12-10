<script setup lang="ts">
import { CalendarDays, CalendarPlus, ChevronDown, Clock, Search, Users } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { useBookingFlowStore } from '@/stores/bookingFlow'
import { CAPACITY_OPTIONS, DURATION_OPTIONS, START_OPTIONS, addMinutes, durationLabel, todayISO } from '@/utils/time'

const flow = useBookingFlowStore()
const router = useRouter()

function find() {
  flow.search()
  router.push('/book')
}
</script>

<template>
  <section class="card panel">
    <h2><CalendarPlus :size="26" color="#2563eb" /> Book a Meeting Room</h2>
    <form @submit.prevent="find">
      <label class="row"><span>Date</span>
        <span class="control"><CalendarDays :size="18" /><input v-model="flow.criteria.date" type="date" :min="todayISO()" required /></span>
      </label>
      <label class="row"><span>Time</span>
        <span class="control"><Clock :size="18" />
          <select v-model="flow.criteria.start"><option v-for="t in START_OPTIONS" :key="t" :value="t">{{ t }} – {{ addMinutes(t, flow.criteria.durationMin) }}</option></select>
          <ChevronDown :size="16" /></span>
      </label>
      <label class="row"><span>Length</span>
        <span class="control"><Clock :size="18" />
          <select v-model.number="flow.criteria.durationMin"><option v-for="d in DURATION_OPTIONS" :key="d" :value="d">{{ durationLabel(d) }}</option></select>
          <ChevronDown :size="16" /></span>
      </label>
      <label class="row"><span>Seats (≥)</span>
        <span class="control"><Users :size="18" />
          <select v-model.number="flow.criteria.capacity"><option v-for="c in CAPACITY_OPTIONS" :key="c" :value="c">{{ c }}</option></select>
          <ChevronDown :size="16" /></span>
      </label>
      <button class="btn btn-primary full" type="submit"><Search :size="18" /> Find Available Rooms</button>
    </form>
  </section>
</template>

<style scoped>
.panel { padding: 20px; }
h2 { display: flex; align-items: center; gap: 12px; font-size: 20px; margin-bottom: 18px; }
form { display: grid; gap: 14px; }
.row { display: grid; grid-template-columns: 86px 1fr; align-items: center; gap: 8px; }
.row > span:first-child { font-weight: 500; }
.full { width: 100%; height: 48px; margin-top: 4px; }
@media (max-width: 600px) {
  .panel { padding: 14px; }
  .row { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}
</style>
