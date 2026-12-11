<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { MapPin, Users } from 'lucide-vue-next'
import LoadFeedback from '@/components/LoadFeedback.vue'
import RoomPhoto from '@/components/RoomPhoto.vue'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { nowMinutes, todayISO, toMinutes } from '@/utils/time'

const route = useRoute()
const rooms = useRoomsStore()
const bookings = useBookingsStore()
const loading = computed(() => rooms.loading || bookings.loading)
const loadError = computed(() => rooms.error || bookings.error)
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q.toLowerCase() : ''))
const shown = computed(() =>
  rooms.rooms.filter((r) => !q.value || `${r.name} ${r.floor} ${r.amenities.join(' ')}`.toLowerCase().includes(q.value)),
)
const inUse = (id: string) =>
  bookings.forRoomOnDate(id, todayISO()).some((b) => toMinutes(b.start) <= nowMinutes() && nowMinutes() < toMinutes(b.end))

function retry() {
  if (rooms.error) void rooms.load()
  if (bookings.error) void bookings.load()
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">Rooms</h1>
    <LoadFeedback v-if="loading || loadError" :loading="loading" :error="loadError" label="Loading rooms…" @retry="retry" />
    <template v-else>
      <p class="page-sub">{{ q ? `Results for “${route.query.q}”` : `${rooms.rooms.length} rooms across the building.` }}</p>
      <div v-if="shown.length" class="grid">
        <article v-for="r in shown" :key="r.id" class="card">
          <RoomPhoto :room-id="r.id" />
          <div class="grow">
            <h2><RouterLink :to="{ name: 'room-detail', params: { id: r.id } }">{{ r.name }}</RouterLink></h2>
            <p class="muted"><Users :size="14" /> {{ r.capacity }} seats · <MapPin :size="14" /> {{ r.floor }}</p>
            <p class="muted">{{ r.amenities.join(', ') }}</p>
          </div>
          <span class="badge" :class="inUse(r.id) ? 'badge-pending' : 'badge-confirmed'">{{ inUse(r.id) ? 'In use' : 'Free now' }}</span>
        </article>
      </div>
      <p v-else class="card empty"><strong>No rooms match</strong>Try a room name like A101 or a floor like Floor 2.</p>
    </template>
  </div>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr)); gap: 16px; margin-top: 24px; }
article { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 12px; }
.room-thumb { grid-column: 1 / -1; width: 100%; height: auto; aspect-ratio: 16 / 7; }
h2 { font-size: 17px; overflow-wrap: anywhere; }
h2 a:hover { text-decoration: underline; }
p { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 14px; margin-top: 2px; }
</style>
