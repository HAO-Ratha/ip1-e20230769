<script setup lang="ts">
import RoomPhoto from '@/components/RoomPhoto.vue'
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarDays, Clock, MapPin, Users } from 'lucide-vue-next'
import BookingStepper from '@/components/BookingStepper.vue'
import DayBar from '@/components/DayBar.vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { useBookingFlowStore } from '@/stores/bookingFlow'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { CAPACITY_OPTIONS, END_OPTIONS, START_OPTIONS, durationLabel, formatDate } from '@/utils/time'

const flow = useBookingFlowStore()
const bookings = useBookingsStore()
const rooms = useRoomsStore()
const router = useRouter()
const loading = computed(() => rooms.loading || bookings.loading)
const loadError = computed(() => rooms.error || bookings.error)
const startTime = computed({
  get: () => flow.criteria.start,
  set: (time: string) => {
    const end = flow.end
    flow.criteria.start = time
    flow.end = end
  },
})
const busyFor = (roomId: string) => bookings.forRoomOnDate(roomId, flow.criteria.date)
const want = computed(() => ({ start: flow.criteria.start, end: flow.end }))
const titleValid = computed(() => flow.title.trim().length >= 3)
const summary = computed(() => `${formatDate(flow.criteria.date)}, ${flow.criteria.start} – ${flow.end} · ${flow.criteria.capacity}+ seats`)

onMounted(() => { if (flow.step === 6) flow.reset() })
function another() { flow.reset() }

function retry() {
  if (rooms.error) void rooms.load()
  if (bookings.error) void bookings.load()
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">Book a Room</h1>
    <p class="page-sub">A short, predictable path with immediate feedback.</p>
    <div class="gap" />
    <BookingStepper :current="flow.step" />

    <p v-if="flow.error && !flow.errorField" class="alert" role="alert">{{ flow.error }}</p>

    <LoadFeedback v-if="loading || loadError" :loading="loading" :error="loadError"
      label="Loading room availability…" @retry="retry" />

    <!-- 02 Search rooms -->
    <form v-else-if="flow.step === 2" class="card pane grid4" @submit.prevent="flow.search()">
      <label class="field"><span>Date</span><input v-model="flow.criteria.date" class="control" type="date" required /></label>
      <div class="field">
        <label for="booking-start">Start</label>
        <select id="booking-start" v-model="startTime" class="control" :aria-invalid="flow.errorField === 'start'"
          :aria-describedby="flow.errorField === 'start' ? 'booking-start-error' : undefined">
          <option v-for="t in START_OPTIONS" :key="t" :value="t">{{ t }}</option>
        </select>
        <span v-if="flow.errorField === 'start'" id="booking-start-error" class="field-error" role="alert">{{ flow.error }}</span>
      </div>
      <div class="field">
        <label for="booking-end">End</label>
        <select id="booking-end" v-model="flow.end" class="control" :aria-invalid="flow.errorField === 'end'"
          :aria-describedby="flow.errorField === 'end' ? 'booking-end-error' : undefined">
          <option v-for="t in END_OPTIONS" :key="t" :value="t">{{ t }}</option>
        </select>
        <span v-if="flow.errorField === 'end'" id="booking-end-error" class="field-error" role="alert">{{ flow.error }}</span>
      </div>
      <label class="field"><span>Seats needed (≥)</span>
        <select v-model.number="flow.criteria.capacity" class="control"><option v-for="c in CAPACITY_OPTIONS" :key="c" :value="c">{{ c }}</option></select></label>
      <button class="btn btn-primary" type="submit">Find available rooms</button>
    </form>

    <!-- 03 Check times -->
    <section v-else-if="flow.step === 3">
      <div class="card pane between">
        <p><CalendarDays :size="16" /> {{ summary }}</p>
        <button class="btn btn-sm" type="button" @click="flow.goTo(2)">Change search</button>
      </div>
      <p v-if="!flow.hasAvailableRooms" class="card empty">
        <strong>No room is free for {{ flow.criteria.capacity }}+ people at {{ flow.criteria.start }} – {{ flow.end }}</strong>
        Try a different time, a shorter meeting, or fewer seats.
      </p>
      <ul v-if="flow.results.length" class="results">
        <li v-for="{ room, available } in flow.results" :key="room.id" class="card">
          <RoomPhoto :room-id="room.id" />
          <div class="info">
            <strong>{{ room.name }}</strong>
            <p class="muted"><Users :size="14" /> {{ room.capacity }} seats · <MapPin :size="14" /> {{ room.floor }} · {{ room.amenities.join(', ') }}</p>
          </div>
          <div class="bar"><DayBar :busy="busyFor(room.id)" :want="want" /></div>
          <button v-if="available" class="btn btn-primary btn-sm" type="button" @click="flow.selectRoom(room.id)">Select room</button>
          <span v-else class="badge badge-pending">Not available</span>
        </li>
      </ul>
    </section>

    <!-- 04 Enter title -->
    <form v-else-if="flow.step === 4" class="card pane stack" @submit.prevent="flow.goTo(5)">
      <p class="muted"><strong>{{ flow.selectedRoom?.name }}</strong> · {{ summary }}</p>
      <label class="field"><span>Meeting title</span>
        <input v-model="flow.title" class="control" minlength="3" maxlength="80" placeholder="e.g. Sprint planning" required autofocus /></label>
      <div class="actions">
        <button class="btn" type="button" @click="flow.goTo(3)">Back</button>
        <button class="btn btn-primary" type="submit" :disabled="!titleValid">Review booking</button>
      </div>
    </form>

    <!-- 05 Confirm -->
    <section v-else-if="flow.step === 5" class="card pane stack">
      <dl class="review">
        <dt>Title</dt><dd>{{ flow.title }}</dd>
        <dt>Room</dt><dd>{{ flow.selectedRoom?.name }} · {{ flow.selectedRoom?.floor }}</dd>
        <dt>Date</dt><dd>{{ formatDate(flow.criteria.date) }}</dd>
        <dt>Time</dt><dd>{{ flow.criteria.start }} – {{ flow.end }} ({{ durationLabel(flow.criteria.durationMin) }})</dd>
      </dl>
      <div class="actions">
        <button class="btn" type="button" :disabled="flow.submitting" @click="flow.goTo(4)">Back</button>
        <button class="btn btn-confirm" type="button" :disabled="flow.submitting" @click="flow.confirm()">Confirm booking</button>
      </div>
    </section>

    <!-- 06 View booking -->
    <section v-else class="card pane stack done">
      <h2>Booking confirmed</h2>
      <p><strong>{{ flow.created?.title }}</strong></p>
      <p class="muted"><MapPin :size="15" /> {{ flow.selectedRoom?.name }} · <Clock :size="15" /> {{ flow.created && formatDate(flow.created.date) }}, {{ flow.created?.start }} – {{ flow.created?.end }}</p>
      <div class="actions">
        <button class="btn" type="button" @click="another">Book another room</button>
        <button class="btn btn-primary" type="button" @click="router.push('/bookings')">View my bookings</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.gap { height: 20px; }
.pane { padding: 20px; margin-bottom: 16px; }
.grid4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 16px; align-items: end; }
.field-error { color: var(--red-600); font-size: 13px; }
.between { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.between p, .muted, .done p { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.stack { display: grid; gap: 16px; max-width: 640px; }
.actions { display: flex; gap: 10px; justify-content: flex-end; }
.results { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.results li { display: grid; grid-template-columns: 58px minmax(0, 1.3fr) minmax(160px, 1fr) auto; gap: 16px; align-items: center; padding: 14px 16px; }
.info p { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px; margin: 2px 0 4px; }
.review { display: grid; grid-template-columns: 90px 1fr; gap: 10px 16px; margin: 0; }
.review dt { color: var(--muted); } .review dd { margin: 0; font-weight: 600; }
.results .badge { justify-self: start; }
.done { background: var(--teal-50); border-color: var(--teal-600); }
.done h2 { font-size: 22px; color: var(--teal-600); }
@media (max-width: 800px) { .results li { grid-template-columns: 58px 1fr; } .bar, .results li > .btn, .results .badge { grid-column: 1 / -1; } }
@media (max-width: 600px) {
  .pane { padding: 14px; }
  .grid4 { grid-template-columns: minmax(0, 1fr); }
  .between, .actions { flex-wrap: wrap; }
  .actions > .btn { flex: 1 1 130px; }
  .review { grid-template-columns: 60px minmax(0, 1fr); }
  .review dd { overflow-wrap: anywhere; }
}
</style>
