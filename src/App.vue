<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useBookingFlowStore } from '@/stores/bookingFlow'
import { useRoomsStore } from '@/stores/rooms'
import { todayISO } from '@/utils/time'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const rooms = useRoomsStore()
const bookings = useBookingsStore()
const flow = useBookingFlowStore()

watch(
  () => auth.user?.id,
  (id, previousId) => {
    bookings.clear()
    flow.reset()
    if (id) void Promise.all([rooms.load(), bookings.load(), bookings.loadSchedule(todayISO())])
    else if (previousId && !route.meta.public) void router.replace({ name: 'login' })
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
