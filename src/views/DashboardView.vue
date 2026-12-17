<script setup lang="ts">
import { computed, onMounted } from 'vue'
import BookPanel from '@/components/BookPanel.vue'
import DateNavigator from '@/components/DateNavigator.vue'
import RoomSchedule from '@/components/RoomSchedule.vue'
import StatCards from '@/components/StatCards.vue'
import UpcomingBookings from '@/components/UpcomingBookings.vue'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'

const auth = useAuthStore()
const bookings = useBookingsStore()
onMounted(() => { void bookings.load() })
const greeting = computed(() => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
})
</script>

<template>
  <div class="dash">
    <div class="main">
      <header>
        <div>
          <h1 class="page-title">{{ greeting }}, {{ auth.firstName }} 👋</h1>
          <p class="page-sub">Find and book a meeting room quickly and easily.</p>
        </div>
        <DateNavigator v-model="bookings.selectedDate" />
      </header>
      <StatCards />
      <RoomSchedule />
    </div>
    <aside><BookPanel /><UpcomingBookings /></aside>
  </div>
</template>

<style scoped>
.dash { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 24px; padding: 28px 32px 40px; align-items: start; }
.main { display: grid; gap: 20px; min-width: 0; }
header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
aside { display: grid; gap: 20px; }
@media (max-width: 1280px) { .dash { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .dash { padding: 20px 16px 32px; } }
</style>
