<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { BookingStats } from '@/api'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels } from '@/services/bookingRules'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { DAY_END, DAY_START, todayISO, toMinutes } from '@/utils/time'

const rooms = useRoomsStore()
const bookings = useBookingsStore()
const today = todayISO()
const stats = ref<BookingStats>()
const statsLoading = ref(false)
const statsError = ref('')

async function loadStats() {
  statsLoading.value = true
  statsError.value = ''
  try {
    stats.value = await api.bookingStats()
  } catch (cause) {
    statsError.value = cause instanceof Error ? cause.message : 'Could not load booking statistics.'
  } finally {
    statsLoading.value = false
  }
}

onMounted(() => {
  void bookings.loadSchedule(today)
  void loadStats()
})

const rows = computed(() =>
  rooms.rooms.map((r) => {
    const mins = bookings.forRoomOnDate(r.id, today).reduce(
      (n, b) => n + Math.max(0, Math.min(toMinutes(b.end), DAY_END) - Math.max(toMinutes(b.start), DAY_START)), 0)
    return { room: r, hours: mins / 60, pct: Math.round((mins / (DAY_END - DAY_START)) * 100) }
  }).sort((a, b) => b.pct - a.pct),
)
</script>

<template>
  <div class="page">
    <h1 class="page-title">Reports</h1>
    <LoadFeedback v-if="statsLoading || statsError" :loading="statsLoading" :error="statsError"
      label="Loading booking counts…" @retry="loadStats" />
    <section v-else-if="stats" class="card box">
      <h2>Booking counts</h2>
      <p>{{ stats.total }} total · {{ stats.overdue }} overdue</p>
      <div class="count-grid">
        <dl aria-label="Bookings by status">
          <div v-for="(count, status) in stats.byStatus" :key="status">
            <dt>{{ bookingLabels[status] }}</dt><dd>{{ count }}</dd>
          </div>
        </dl>
        <dl aria-label="Bookings by room">
          <div v-for="room in stats.byRoom" :key="room.id">
            <dt>{{ room.name }}</dt><dd>{{ room.total }}</dd>
          </div>
        </dl>
      </div>
    </section>
    <p class="page-sub">Room use today, 08:00 – 18:00.</p>
    <LoadFeedback v-if="bookings.scheduleLoading[today] || bookings.scheduleErrors[today] || rooms.loading || rooms.error"
      :loading="bookings.scheduleLoading[today] || rooms.loading" :error="bookings.scheduleErrors[today] || rooms.error"
      label="Loading room usage…" @retry="bookings.loadSchedule(today); rooms.load()" />
    <div v-else-if="rows.length" class="card box">
      <div v-for="row in rows" :key="row.room.id" class="line">
        <strong>{{ row.room.name }}</strong>
        <div class="track" role="img" :aria-label="`${row.pct}% booked`"><i :style="{ width: row.pct + '%' }" /></div>
        <span class="muted">{{ row.hours.toFixed(1) }} hr · {{ row.pct }}%</span>
      </div>
    </div>
    <p v-else class="card empty">No rooms to report.</p>
  </div>
</template>

<style scoped>
.box { margin-top: 24px; padding: 8px 20px; }
.count-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.count-grid dl > div { display: flex; justify-content: space-between; gap: 12px; }
.line { display: grid; grid-template-columns: 120px 1fr 120px; gap: 16px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--line); }
.line:last-child { border-bottom: 0; }
.track { height: 12px; background: var(--bg); border-radius: 6px; overflow: hidden; }
.track i { display: block; height: 100%; background: var(--blue-600); border-radius: 6px; }
.muted { text-align: right; font-size: 14px; }
@media (max-width: 600px) {
  .line { grid-template-columns: minmax(0, 1fr) auto; gap: 6px 12px; }
  .track { grid-column: 1 / -1; grid-row: 2; }
}
</style>
