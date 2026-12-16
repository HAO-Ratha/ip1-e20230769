<script setup lang="ts">
import { CalendarCheck, Clock, Layers } from 'lucide-vue-next'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'

const bookings = useBookingsStore()
const rooms = useRoomsStore()
</script>

<template>
  <div class="stats">
    <article class="card stat"><span class="ic blue"><CalendarCheck :size="26" /></span><div><strong>{{ bookings.myToday.length }}</strong><p>My Bookings Today</p></div></article>
    <article class="card stat"><span class="ic blue"><Layers :size="26" /></span><div><strong>{{ rooms.rooms.length }}</strong><p>Meeting Rooms</p></div></article>
    <article class="card stat"><span class="ic green"><Clock :size="26" /></span><div><strong>{{ bookings.availabilityToday === null ? '—' : bookings.availabilityToday + '%' }}</strong><p>Availability Today</p></div></article>
  </div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; }
.stat { display: flex; align-items: center; gap: 14px; padding: 16px 18px; }
.stat strong { font-size: 26px; line-height: 1.1; display: block; }
.stat p { color: var(--muted); font-size: 14px; }
.ic { width: 52px; height: 52px; border-radius: 12px; display: grid; place-items: center; flex: none; }
.ic.blue { background: var(--blue-50); color: var(--blue-600); }
.ic.purple { background: var(--purple-100); color: var(--purple-600); }
.ic.green { background: var(--green-100); color: var(--green-600); }
</style>
