<script setup lang="ts">
import { ref } from 'vue'
import { CalendarDays, CalendarCheck, MapPin, MoreHorizontal } from 'lucide-vue-next'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { useAuthStore } from '@/stores/auth'
import { bookingLabels, canCancel } from '@/services/bookingRules'
import { todayISO, formatDate } from '@/utils/time'

const bookings = useBookingsStore()
const rooms = useRoomsStore()
const auth = useAuthStore()
const openId = ref<string | null>(null)
const error = ref('')
const whenLabel = (date: string) => (date === todayISO() ? 'Today' : formatDate(date))
async function cancel(id: string) {
  openId.value = null
  error.value = ''
  try {
    await bookings.update(id, 'cancel')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not cancel the booking.'
  }
}
</script>

<template>
  <section class="card up">
    <header>
      <h2><CalendarCheck :size="24" color="#2563eb" /> My Upcoming Bookings</h2>
      <RouterLink to="/bookings" class="link">View All</RouterLink>
    </header>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <ul v-if="bookings.myUpcoming.length">
      <li v-for="b in bookings.myUpcoming.slice(0, 3)" :key="b.id" :class="`tone-${b.tone}`">
        <div class="top">
          <strong>{{ b.title }}</strong>
          <span class="badge" :class="b.status === 'KEY_ISSUED' ? 'badge-pending' : 'badge-confirmed'">{{ bookingLabels[b.status] }}</span>
          <button v-if="auth.user && canCancel(b, auth.user, Date.now())" type="button" class="more" aria-label="Booking options" @click="openId = openId === b.id ? null : b.id"><MoreHorizontal :size="18" /></button>
          <div v-if="openId === b.id" class="pop card"><button class="btn btn-sm btn-danger" type="button" @click="cancel(b.id)">Cancel booking</button></div>
        </div>
        <p><CalendarDays :size="15" /> {{ whenLabel(b.date) }}, {{ b.start }} – {{ b.end }}</p>
        <p><MapPin :size="15" /> {{ rooms.byId(b.roomId)?.name }}</p>
      </li>
    </ul>
    <p v-else class="empty"><strong>No upcoming bookings</strong>Find a room to book your next meeting.</p>
  </section>
</template>

<style scoped>
.up { padding: 18px 20px 20px; }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
h2 { display: flex; align-items: center; gap: 10px; font-size: 18px; }
.link { color: var(--blue-600); font-weight: 600; font-size: 14px; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
li { position: relative; padding: 12px 14px 12px 18px; border: 1px solid var(--line); border-radius: 10px; }
li::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 4px; border-radius: 4px; background: var(--blue-600); }
li.tone-purple::before { background: var(--purple-600); } li.tone-green::before { background: var(--green-600); }
.top { display: flex; align-items: center; gap: 8px; position: relative; }
.top strong { flex: 1; }
.more { background: none; border: 0; width: 30px; height: 30px; border-radius: 8px; }
.more:hover { background: var(--bg); }
.pop { position: absolute; right: 0; top: 32px; padding: 6px; z-index: 5; }
li p { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 14px; margin-top: 4px; }
</style>
