<script setup lang="ts">
import { computed, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, CheckCircle2 } from 'lucide-vue-next'
import BookingStepper from '@/components/BookingStepper.vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingTime } from '@/services/bookingRules'
import { useBookingFlowStore } from '@/stores/bookingFlow'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { addMinutes, DURATION_OPTIONS, END_OPTIONS, START_OPTIONS, durationLabel, formatDate } from '@/utils/time'

const flow = useBookingFlowStore()
const bookings = useBookingsStore()
const rooms = useRoomsStore()
const route = useRoute()
const loading = computed(() => rooms.loading)
const loadError = computed(() => rooms.error)
const scheduleLoading = computed(() => bookings.scheduleLoading[flow.criteria.date])
const scheduleError = computed(() => bookings.scheduleErrors[flow.criteria.date] || '')
const currentStep = computed(() => flow.selectedRoom ? flow.step : 1)
const titleValid = computed(() => flow.title.trim().length >= 3)
const durations = computed(() => Array.from(new Set([...DURATION_OPTIONS, flow.criteria.durationMin]))
  .filter((value) => value > 0).sort((a, b) => a - b))
const slots = computed(() => START_OPTIONS.map((start) => {
  const past = bookingTime(flow.criteria.date, start) <= Date.now()
  const end = addMinutes(start, Math.max(flow.criteria.durationMin, 30))
  const occupied = !!flow.selectedRoom && bookings.isFree(flow.selectedRoom.id, flow.criteria.date, start, end) === false
  return { start, past, occupied }
}))

watch(() => route.query.room, (requested, previous) => {
  if (typeof requested === 'string') {
    flow.reset()
    flow.selectRoom(requested)
    const { date, start, end } = route.query
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) flow.criteria.date = date
    if (typeof start === 'string' && START_OPTIONS.includes(start)) flow.criteria.start = start
    if (typeof end === 'string' && END_OPTIONS.includes(end)) flow.end = end
    flow.goTo(2)
  } else if (previous || flow.step === 4) {
    flow.reset()
  }
}, { immediate: true })
watch(() => flow.criteria.date, (date) => { void bookings.loadSchedule(date) }, { immediate: true })

watch(loading, (waiting) => {
  if (!waiting && flow.selectedRoom && flow.criteria.capacity > flow.selectedRoom.capacity) {
    flow.selectRoom(flow.selectedRoom.id)
  }
})

watchEffect(() => {
  if (currentStep.value !== 1 || flow.selectedRoom) return
  const first = flow.timeFirst ? flow.results.find((result) => result.available) : flow.results[0]
  if (first) flow.selectRoom(first.room.id)
})

function retry() {
  if (rooms.error) void rooms.load()
  void bookings.loadSchedule(flow.criteria.date)
}
</script>

<template>
  <div class="page booking">
    <header class="page-heading">
      <div>
        <h1 class="page-title">Book a Room</h1>
        <p class="page-sub">Choose a room and a time for your meeting.</p>
      </div>
      <BookingStepper :current="currentStep" />
    </header>

    <LoadFeedback v-if="loading || loadError" :loading="loading" :error="loadError"
      label="Loading room availability…" @retry="retry" />
    <div v-else class="booking-layout">
      <aside class="card summary" aria-label="Selected booking">
        <h2>Selected booking</h2>
        <p v-if="!flow.selectedRoom" class="muted">Choose a room to see your booking details.</p>
        <template v-else>
          <p class="room-name">{{ flow.selectedRoom.name }}</p>
          <p class="muted">{{ flow.selectedRoom.floor }} · {{ flow.selectedRoom.capacity }} seats</p>
          <dl>
            <dt>Date</dt><dd>{{ flow.criteria.date ? formatDate(flow.criteria.date) : '—' }}</dd>
            <dt>Time</dt><dd>{{ flow.criteria.start }} – {{ flow.end }}</dd>
            <dt>Attendees</dt><dd>{{ flow.criteria.capacity }}</dd>
          </dl>
        </template>
      </aside>

      <section class="card booking-panel" aria-label="Booking form">
        <LoadFeedback v-if="currentStep <= 2 && (scheduleLoading || scheduleError)"
          :loading="scheduleLoading" :error="scheduleError" label="Loading room availability…" @retry="retry" />
        <p v-if="flow.error && (currentStep !== 2 || !flow.errorField)" class="alert" role="alert">{{ flow.error }}</p>
        <template v-if="currentStep === 1">
          <h2>Step 1 — Select room</h2>
          <p v-if="!flow.results.length" class="muted">No rooms match the requested capacity.</p>
          <div v-else class="room-options">
            <button v-for="{ room, available } in flow.results" :key="room.id" class="room-option" type="button"
              :aria-pressed="flow.selectedRoom?.id === room.id" @click="flow.selectRoom(room.id)">
              <span class="option-heading">
                <strong>{{ room.name }}</strong>
                <span v-if="available !== undefined" class="badge" :class="available ? 'badge-confirmed' : 'badge-pending'">{{ available ? 'Available' : 'In use' }}</span>
              </span>
              <span class="muted">{{ room.floor }} · {{ room.capacity }} seats · {{ room.amenities.join(', ') }}</span>
            </button>
          </div>
          <div class="actions">
            <RouterLink v-if="flow.timeFirst" class="btn" :to="{ name: 'dashboard' }">Change search</RouterLink>
            <button class="btn btn-primary" type="button" :disabled="!flow.selectedRoom" @click="flow.goTo(2)">
              Continue to date &amp; time <ArrowRight :size="17" aria-hidden="true" />
            </button>
          </div>
        </template>

        <form v-else-if="currentStep === 2" class="step-form" @submit.prevent="flow.review()">
          <h2>Step 2 — Date &amp; time</h2>
          <div class="time-fields">
            <label class="field"><span>Date</span><input v-model="flow.criteria.date" class="control" type="date" required /></label>
            <div class="field"><label for="booking-length">Length</label><select id="booking-length" v-model.number="flow.criteria.durationMin" class="control"><option v-for="length in durations" :key="length" :value="length">{{ durationLabel(length) }}</option></select></div>
            <div class="field">
              <label for="booking-end">End time</label>
              <select id="booking-end" v-model="flow.end" class="control" :aria-invalid="flow.errorField === 'end'"
                :aria-describedby="flow.errorField === 'end' ? 'booking-end-error' : undefined">
                <option v-for="time in END_OPTIONS" :key="time">{{ time }}</option>
              </select>
              <p v-if="flow.errorField === 'end'" id="booking-end-error" class="field-error" role="alert">{{ flow.error }}</p>
            </div>
            <label class="field">
              <span>Attendees</span>
              <input v-model.number="flow.criteria.capacity" class="control" type="number" min="1" :max="flow.selectedRoom?.capacity" required />
            </label>
          </div>

          <fieldset :aria-describedby="flow.errorField === 'start' ? 'booking-start-error' : undefined">
            <legend>Start time</legend>
            <div class="slots">
              <label v-for="slot in slots" :key="slot.start" class="slot" :class="{ blocked: slot.past || slot.occupied }">
                <input v-model="flow.criteria.start" type="radio" name="start" :value="slot.start" :disabled="slot.past || slot.occupied" />
                <span>{{ slot.start }}<small v-if="slot.occupied">In use</small><small v-else-if="slot.past">Past</small></span>
              </label>
            </div>
            <p v-if="flow.errorField === 'start'" id="booking-start-error" class="field-error" role="alert">{{ flow.error }}</p>
          </fieldset>
          <div class="actions">
            <button class="btn" type="button" @click="flow.goTo(1)">Back</button>
            <button class="btn btn-primary" type="submit">Review booking <ArrowRight :size="17" aria-hidden="true" /></button>
          </div>
        </form>

        <form v-else-if="currentStep === 3" class="step-form" @submit.prevent="flow.confirm()">
          <h2>Step 3 — Review booking</h2>
          <label class="field">
            <span>Meeting title</span>
            <input v-model="flow.title" class="control" minlength="3" maxlength="80" placeholder="e.g. Project planning" required />
          </label>
          <dl class="details">
            <dt>Room</dt><dd>{{ flow.selectedRoom?.name }} · {{ flow.selectedRoom?.floor }}</dd>
            <dt>Date</dt><dd>{{ formatDate(flow.criteria.date) }}</dd>
            <dt>Time</dt><dd>{{ flow.criteria.start }} – {{ flow.end }} ({{ durationLabel(flow.criteria.durationMin) }})</dd>
            <dt>Attendees</dt><dd>{{ flow.criteria.capacity }}</dd>
          </dl>
          <div class="actions">
            <button class="btn" type="button" :disabled="flow.submitting" @click="flow.goTo(2)">Back</button>
            <button class="btn btn-primary" type="submit" :disabled="!titleValid || flow.submitting">
              {{ flow.submitting ? 'Confirming…' : 'Confirm booking' }}
            </button>
          </div>
        </form>

        <div v-else class="confirmed">
          <CheckCircle2 :size="38" aria-hidden="true" />
          <h2>Booking confirmed</h2>
          <p v-if="flow.created"><strong>{{ flow.created.title }}</strong> · {{ flow.selectedRoom?.name }}</p>
          <div class="actions">
            <button class="btn" type="button" @click="flow.reset()">Book another room</button>
            <RouterLink class="btn btn-primary" :to="{ name: 'bookings' }">View my bookings</RouterLink>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.booking { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; }
.page-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px 20px; flex-wrap: wrap; }
.booking-layout { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.summary { grid-column: 2; grid-row: 1; padding: 16px; display: grid; gap: 8px; overflow-wrap: anywhere; }
.booking-panel { grid-column: 1; grid-row: 1; display: grid; gap: 16px; padding: 24px; }
h2 { font-size: 19px; line-height: 1.35; }
.summary h2 { font-size: 17px; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
.room-name { font-weight: 700; color: var(--navy-700); }
.room-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-content: start; gap: 12px; max-height: 300px; overflow: auto; padding: 2px; }
.room-option { display: grid; gap: 4px; padding: 15px; text-align: left; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.room-option:hover, .room-option[aria-pressed='true'] { border-color: var(--navy-700); background: var(--blue-50); }
.room-option[aria-pressed='true'] { box-shadow: inset 0 0 0 1px var(--navy-700); }
.option-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 8px; }
.room-option .muted { font-size: 13px; }
.actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.step-form, .confirmed { display: grid; gap: 16px; }
.time-fields { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend { margin-bottom: 8px; font-size: 14px; font-weight: 600; }
.slots { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; max-height: 156px; overflow: auto; padding: 3px; }
.slot { position: relative; }
.slot input { position: absolute; opacity: 0; }
.slot > span { display: grid; place-items: center; align-content: center; min-height: 44px; gap: 0; border: 1px solid var(--outline); border-radius: 8px; cursor: pointer; }
.slot input:checked + span { background: var(--blue-100); color: var(--navy-700); border-color: var(--navy-700); font-weight: 600; }
.slot input:focus-visible + span { outline: 2px solid var(--blue-600); outline-offset: 1px; }
.slot.blocked > span { background: var(--bg); color: var(--muted); border-color: var(--line); cursor: not-allowed; }
.slot small { line-height: 1.1; font-size: 11px; }
.field-error { color: var(--red-600); font-size: 13px; }
.summary dl, .details { display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; margin: 0; }
.summary dl { border-top: 1px solid var(--line); padding-top: 8px; font-size: 13px; }
dt { color: var(--muted); }
dd { margin: 0; font-weight: 600; }
.summary dd { text-align: right; }
.confirmed > svg { color: var(--green-600); }
@media (max-width: 850px) {
  .booking-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .summary, .booking-panel { grid-column: auto; grid-row: auto; }
}
@media (max-width: 600px) {
  .booking { gap: 14px; }
  .page-sub { display: none; }
  .booking-panel, .summary { padding: 14px; }
  .room-options { grid-template-columns: minmax(0, 1fr); max-height: 232px; }
  .time-fields, .slots { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .actions .btn-primary { flex: 1; }
}
</style>
