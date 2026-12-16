<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useBookingFlowStore } from '@/stores/bookingFlow'
import { useRoomsStore } from '@/stores/rooms'
import { todayISO } from '@/utils/time'

const route = useRoute()
const auth = useAuthStore()
const rooms = useRoomsStore()
const bookings = useBookingsStore()
const flow = useBookingFlowStore()

watch(
  () => auth.user?.id,
  (id) => {
    bookings.clear()
    flow.reset()
    if (id) void Promise.all([rooms.load(), bookings.load(), bookings.loadSchedule(todayISO())])
  },
  { immediate: true },
)
</script>

<template>
  <RouterView v-if="route.meta.public" />
  <div v-else class="shell">
    <AppHeader />
    <main class="shell-main"><RouterView /></main>
  </div>
</template>
