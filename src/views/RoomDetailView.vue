<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { api } from '@/api'
import LoadFeedback from '@/components/LoadFeedback.vue'
import RoomPhoto from '@/components/RoomPhoto.vue'
import { useRoomsStore } from '@/stores/rooms'
import { campusInstant, todayISO } from '@/utils/time'
import NotFoundView from './NotFoundView.vue'

const props = defineProps<{ id: string }>()
const rooms = useRoomsStore()
const room = computed(() => rooms.byId(props.id))
const date = ref(todayISO())
const start = ref('10:00')
const end = ref('11:00')
const available = ref<boolean>()
const checking = ref(false)
const error = ref('')
let request: AbortController | undefined

function resetAvailability() {
  request?.abort()
  available.value = undefined
  checking.value = false
  error.value = ''
}

watch([() => props.id, date, start, end], resetAvailability)
onBeforeUnmount(() => request?.abort())

async function checkAvailability() {
  resetAvailability()
  const from = campusInstant(date.value, start.value)
  const to = campusInstant(date.value, end.value)
  if (!(to > from)) {
    error.value = 'End time must be after start time'
    return
  }
  const controller = new AbortController()
  request = controller
  checking.value = true
  try {
    const result = await api.roomAvailability(props.id, from.toISOString(), to.toISOString(), controller.signal)
    if (!controller.signal.aborted) available.value = result.available
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Could not check availability.'
  } finally {
    if (!controller.signal.aborted) checking.value = false
  }
}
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
      <form class="card details availability-check" @submit.prevent="checkAvailability">
        <h2>Check availability</h2>
        <label class="field"><span>Date</span><input v-model="date" class="control" type="date" required /></label>
        <label class="field"><span>Start time</span><input v-model="start" class="control" type="time" required /></label>
        <label class="field"><span>End time</span><input v-model="end" class="control" type="time" required /></label>
        <button class="btn btn-primary" type="submit" :disabled="checking">{{ checking ? 'Checking…' : 'Check availability' }}</button>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p v-else-if="available !== undefined" role="status">{{ available ? 'Available for this time' : 'Unavailable for this time' }}</p>
      </form>
    </template>
  </div>
</template>

<style scoped>
.back { display: inline-block; margin-bottom: 12px; color: var(--navy-700); }
.back:hover { text-decoration: underline; }
.details { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start; margin-top: 24px; padding: 16px; max-width: 820px; }
.room-thumb { width: 100%; height: auto; aspect-ratio: 16 / 9; }
.availability-check { margin-top: 16px; }
.availability-check h2, .availability-check p { grid-column: 1 / -1; }
h2 { margin-bottom: 8px; font-size: 18px; }
ul { margin: 0; padding-inline-start: 20px; }
.btn { margin-top: 16px; }
@media (max-width: 600px) { .details { grid-template-columns: minmax(0, 1fr); } }
</style>
