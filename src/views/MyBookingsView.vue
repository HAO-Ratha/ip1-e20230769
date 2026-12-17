<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CheckCircle2, CalendarPlus, Clock, XCircle } from 'lucide-vue-next'
import { api } from '@/api'
import BookingStatusFilter from '@/components/BookingStatusFilter.vue'
import ListPagination from '@/components/ListPagination.vue'
import { usePagedList } from '@/utils/usePagedList'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels, bookingTime, canCancel, validateBookingTime } from '@/services/bookingRules'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking } from '@/types'
import { campusInstant, formatDate } from '@/utils/time'

const auth = useAuthStore()
const bookings = useBookingsStore()
const rooms = useRoomsStore()
const now = ref(Date.now())
const targetBooking = ref<Booking>()
const dialog = ref<HTMLDialogElement>()
const error = ref('')
const saving = ref(false)
const editDialog = ref<HTMLDialogElement>()
const editing = ref<Booking>()
const draftTitle = ref('')
const draftStart = ref('')
const draftEnd = ref('')
const editError = ref('')
const savingEdit = ref(false)

const { query, result, loading, error: listError, filter, go, reload } = usePagedList(
  ['status', 'period'],
  (values, signal) => api.bookingsPage(false, values, signal),
)
const status = computed({
  get: () => query.value.status ?? '',
  set: (value) => { void filter({ status: value || undefined }) },
})
const period = computed({
  get: () => query.value.period ?? '',
  set: (value) => { void filter({ period: value || undefined }) },
})
const shown = computed(() => result.value.data)

let timer: ReturnType<typeof setInterval>
onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 30_000) })
onUnmounted(() => clearInterval(timer))

function canEdit(booking: Booking) {
  return booking.organizerId === auth.user?.id && booking.status === 'CONFIRMED' &&
    bookingTime(booking.date, booking.start) > now.value
}

function openEdit(booking: Booking) {
  editing.value = booking
  draftTitle.value = booking.title
  draftStart.value = `${booking.date}T${booking.start}`
  draftEnd.value = `${booking.endDate ?? booking.date}T${booking.end}`
  editError.value = ''
  editDialog.value?.showModal()
}

async function saveEdit() {
  const booking = editing.value
  if (!booking || savingEdit.value) return
  editError.value = ''
  savingEdit.value = true
  try {
    const title = draftTitle.value.trim()
    const [date, start] = draftStart.value.split('T')
    const [endDate, end] = draftEnd.value.split('T')
    if (!title) throw new Error('Enter a meeting title.')
    validateBookingTime({ date, start, endDate, end }, Date.now())
    const unchangedStart = date === booking.date && start === booking.start
    const unchangedEnd = endDate === (booking.endDate ?? booking.date) && end === booking.end
    const updated = await api.editBooking(booking.id, {
      title,
      startTime: unchangedStart && booking.startTime ? booking.startTime : campusInstant(date, start).toISOString(),
      endTime: unchangedEnd && booking.endTime ? booking.endTime : campusInstant(endDate, end).toISOString(),
    })
    editDialog.value?.close()
    reload()
    for (const day of new Set([booking.date, booking.endDate, updated.date, updated.endDate])) {
      if (day) void bookings.loadSchedule(day, true)
    }
  } catch (cause) {
    editError.value = cause instanceof Error ? cause.message : 'Could not edit the booking.'
  } finally {
    savingEdit.value = false
  }
}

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
    reload()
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

    <div class="tabs">
      <BookingStatusFilter v-model="status" />
      <label class="field">
        <span>Booking period</span>
        <select v-model="period" class="control">
          <option value="">All dates</option>
          <option value="upcoming">Upcoming active bookings</option>
          <option value="past">Past active bookings</option>
        </select>
      </label>
    </div>
    <LoadFeedback v-if="loading || rooms.loading || listError || rooms.error"
      :loading="loading || rooms.loading" :error="listError || rooms.error" label="Loading bookings…"
      @retry="reload(); rooms.load()" />
    <template v-else>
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
          <div class="booking-actions">
            <button v-if="canEdit(booking)" class="btn" type="button" @click="openEdit(booking)">Edit booking</button>
            <button v-if="auth.user && canCancel(booking, auth.user, now)"
              class="btn cancel-button" type="button" @click="requestCancel(booking)">Cancel booking</button>
          </div>
        </li>
      </ul>
      <div v-else class="card empty">
        <strong>No bookings match</strong>
        <RouterLink class="btn btn-primary" :to="{ name: 'rooms' }">Find a room</RouterLink>
      </div>
      <ListPagination v-bind="result" @change="go" />
    </template>

    <dialog ref="editDialog" class="card cancel-dialog" aria-labelledby="edit-heading"
      @close="editing = undefined" @cancel="(event) => { if (savingEdit) event.preventDefault() }">
      <form id="edit-booking-form" @submit.prevent="saveEdit">
        <h2 id="edit-heading">Edit booking</h2>
        <p v-if="editError" class="alert" role="alert">{{ editError }}</p>
        <label class="field"><span>Meeting title</span>
          <input id="edit-booking-title" v-model="draftTitle" class="control" required />
        </label>
        <label class="field"><span>Start time (campus time)</span>
          <input v-model="draftStart" class="control" type="datetime-local" required />
        </label>
        <label class="field"><span>End time (campus time)</span>
          <input v-model="draftEnd" class="control" type="datetime-local" required />
        </label>
        <div class="dialog-actions">
          <button class="btn" type="button" :disabled="savingEdit" @click="editDialog?.close()">Close</button>
          <button class="btn btn-primary" type="submit" :disabled="savingEdit">Save changes</button>
        </div>
      </form>
    </dialog>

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
.booking-actions { display: flex; flex-wrap: wrap; justify-content: end; gap: 8px; }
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
