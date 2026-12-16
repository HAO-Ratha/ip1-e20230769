<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CheckCircle2, CalendarPlus, Clock, XCircle } from 'lucide-vue-next'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels, bookingTime, canCancel } from '@/services/bookingRules'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking } from '@/types'
import { formatDate } from '@/utils/time'

type StatusGroup = 'upcoming' | 'completed' | 'cancelled' | 'past'
const auth = useAuthStore()
const bookings = useBookingsStore()
const rooms = useRoomsStore()
const now = ref(Date.now())
const activeTab = ref<StatusGroup>('upcoming')
const targetBooking = ref<Booking>()
const dialog = ref<HTMLDialogElement>()
const error = ref('')
const saving = ref(false)

const groups = computed(() => {
  const list: Record<StatusGroup, Booking[]> = { upcoming: [], completed: [], cancelled: [], past: [] }
  for (const booking of bookings.mine) {
    if (booking.status === 'COMPLETED') list.completed.push(booking)
    else if (booking.status === 'CANCELLED') list.cancelled.push(booking)
    else if (bookingTime(booking.endDate ?? booking.date, booking.end) <= now.value) list.past.push(booking)
    else list.upcoming.push(booking)
  }
  return list
})
const tabs = computed(() => ([
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'past', label: 'Past' },
] as const).filter((tab) => tab.id !== 'past' || groups.value.past.length > 0))
const shown = computed(() => groups.value[activeTab.value])

let timer: ReturnType<typeof setInterval>
onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 30_000) })
onUnmounted(() => clearInterval(timer))

function requestCancel(booking: Booking) {
  targetBooking.value = booking
  error.value = ''
  dialog.value?.showModal()
}

async function cancel() {
  if (!targetBooking.value || saving.value) return
  saving.value = true
  error.value = ''
  try {
    await bookings.update(targetBooking.value.id, 'cancel')
    activeTab.value = 'cancelled'
    dialog.value?.close()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not cancel the booking.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page bookings">
    <header class="page-heading">
      <h1 class="page-title">My Bookings</h1>
      <RouterLink class="btn btn-primary new-booking" :to="{ name: 'book' }">
        <CalendarPlus :size="17" aria-hidden="true" /><span>New<span class="desktop-label"> booking</span></span>
      </RouterLink>
      <p class="page-sub">Manage your upcoming, completed, and cancelled reservations.</p>
    </header>

    <LoadFeedback v-if="bookings.loading || rooms.loading || bookings.error || rooms.error"
      :loading="bookings.loading || rooms.loading" :error="bookings.error || rooms.error" label="Loading bookings…"
      @retry="bookings.load(); rooms.load()" />
    <template v-else>
      <div class="tabs" role="group" aria-label="Booking status">
        <button v-for="tab in tabs" :key="tab.id" class="btn" type="button" :class="{ 'btn-primary': activeTab === tab.id }"
          :aria-pressed="activeTab === tab.id" @click="activeTab = tab.id">
          {{ tab.label }} <span class="desktop-label">({{ groups[tab.id].length }})</span>
        </button>
      </div>

      <ul v-if="shown.length" class="booking-list" aria-label="My bookings">
        <li v-for="booking in shown" :key="booking.id" class="card booking-card">
          <div class="booking-body">
            <div class="booking-heading">
              <h2>{{ booking.title }}</h2>
              <span class="badge" :class="booking.status.toLowerCase()">
                <XCircle v-if="booking.status === 'CANCELLED'" :size="15" aria-hidden="true" />
                <Clock v-else-if="booking.status === 'KEY_ISSUED'" :size="15" aria-hidden="true" />
                <CheckCircle2 v-else :size="15" aria-hidden="true" />
                {{ bookingLabels[booking.status] }}
              </span>
            </div>
            <p class="muted">
              {{ rooms.byId(booking.roomId)?.name ?? booking.roomId }}
              <template v-if="rooms.byId(booking.roomId)"> ({{ rooms.byId(booking.roomId)?.floor }})</template>
              · {{ formatDate(booking.date) }} · {{ booking.start }} – {{ booking.end }}
            </p>
          </div>
          <button v-if="activeTab === 'upcoming' && auth.user && canCancel(booking, auth.user, now)"
            class="btn cancel-button" type="button" @click="requestCancel(booking)">Cancel booking</button>
        </li>
      </ul>
      <div v-else class="card empty">
        <strong>{{ bookings.mine.length ? 'No bookings in this view' : 'No bookings yet' }}</strong>
        <RouterLink class="btn btn-primary" :to="{ name: 'rooms' }">Find a room</RouterLink>
      </div>
    </template>

    <dialog ref="dialog" class="card cancel-dialog" aria-labelledby="cancel-heading"
      @close="targetBooking = undefined" @cancel="(event) => { if (saving) event.preventDefault() }">
      <form @submit.prevent="cancel">
        <h2 id="cancel-heading">Cancel booking?</h2>
        <p class="muted">Cancelling {{ targetBooking?.title }} releases the room for someone else.</p>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <div class="dialog-actions">
          <button class="btn" type="button" :disabled="saving" @click="dialog?.close()">Keep booking</button>
          <button class="btn cancel-button" type="submit" :disabled="saving">{{ saving ? 'Cancelling…' : 'Confirm cancellation' }}</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.bookings { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
.page-heading { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 12px; }
.page-heading .page-sub { grid-column: 1 / -1; }
.new-booking { flex: none; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
.tabs .btn:not(.btn-primary) { background: transparent; border-color: transparent; }
.tabs .btn:not(.btn-primary):hover { background: var(--surface); }
.booking-list { display: grid; gap: 12px; list-style: none; margin: 0; padding: 0; }
.booking-card { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.booking-body { min-width: 0; display: grid; gap: 6px; overflow-wrap: anywhere; }
.booking-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.booking-heading h2 { font-size: 17px; }
.booking-heading .badge { gap: 4px; min-height: 26px; }
.booking-heading .confirmed { background: var(--blue-100); color: var(--navy-700); }
.booking-heading .key_issued { background: #fef3c7; color: var(--amber-600); }
.booking-heading .completed { background: var(--green-100); color: #14532d; }
.booking-heading .cancelled { background: #fee2e2; color: #991b1b; }
.cancel-button { flex: none; background: var(--red-600); color: white; border-color: var(--red-600); }
.cancel-button:hover:not(:disabled) { background: #b91c1c; }
.cancel-dialog { width: min(460px, calc(100% - 32px)); padding: 22px; }
.cancel-dialog::backdrop { background: rgb(20 35 59 / 46%); }
.cancel-dialog form { display: grid; gap: 14px; }
.cancel-dialog h2 { font-size: 20px; }
.dialog-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.empty .btn { margin-top: 12px; }
@media (max-width: 600px) {
  .bookings { gap: 15px; }
  .desktop-label { display: none; }
  .tabs { gap: 4px; }
  .tabs .btn { flex: 1 1 auto; padding-inline: 8px; font-size: 12px; }
  .booking-card { align-items: stretch; flex-direction: column; padding: 14px; }
  .new-booking { padding-inline: 12px; }
  .booking-heading .badge { flex: none; }
  .dialog-actions > * { flex: 1 1 auto; }
}
</style>
