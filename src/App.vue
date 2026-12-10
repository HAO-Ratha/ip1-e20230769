<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'

const route = useRoute()
const auth = useAuthStore()
const rooms = useRoomsStore()
const bookings = useBookingsStore()

watch(
  () => auth.isAuthenticated,
  (signedIn) => { if (signedIn) Promise.all([rooms.load(), bookings.load()]) },
  { immediate: true },
)
</script>

<template>
  <RouterView v-if="route.meta.public" />
  <div v-else class="shell">
    <AppHeader />
    <div class="shell-body">
      <AppSidebar />
      <main class="shell-main"><RouterView /></main>
    </div>
  </div>
</template>
