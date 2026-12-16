<script setup lang="ts">
import { computed } from 'vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import RoomPhoto from '@/components/RoomPhoto.vue'
import { useRoomsStore } from '@/stores/rooms'
import NotFoundView from './NotFoundView.vue'

const props = defineProps<{ id: string }>()
const rooms = useRoomsStore()
const room = computed(() => rooms.byId(props.id))
</script>

<template>
  <div class="page">
    <LoadFeedback v-if="rooms.loading || rooms.error" :loading="rooms.loading" :error="rooms.error"
      label="Loading room details…" @retry="rooms.load()" />
    <NotFoundView v-else-if="!room" heading="Room not found" description="There is no room with this ID." />
    <template v-else>
      <RouterLink :to="{ name: 'rooms' }" class="back">← All rooms</RouterLink>
      <h1 class="page-title">{{ room.name }}</h1>
      <p class="page-sub">{{ room.floor }} · {{ room.capacity }} seats</p>

      <section class="card details">
        <RoomPhoto :room-id="room.id" />
        <div>
          <h2>Facilities</h2>
          <ul v-if="room.amenities.length">
            <li v-for="item in room.amenities" :key="item">{{ item }}</li>
          </ul>
          <p v-else class="muted">No facilities listed.</p>
          <RouterLink class="btn btn-primary" :to="{ name: 'book', query: { room: room.id } }">Find a booking time</RouterLink>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.back { display: inline-block; margin-bottom: 12px; color: var(--navy-700); }
.back:hover { text-decoration: underline; }
.details { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start; margin-top: 24px; padding: 16px; max-width: 820px; }
.room-thumb { width: 100%; height: auto; aspect-ratio: 16 / 9; }
h2 { margin-bottom: 8px; font-size: 18px; }
ul { margin: 0; padding-inline-start: 20px; }
.btn { margin-top: 16px; }
@media (max-width: 600px) { .details { grid-template-columns: minmax(0, 1fr); } }
</style>
