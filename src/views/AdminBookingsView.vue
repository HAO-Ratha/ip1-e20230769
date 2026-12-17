<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api } from '@/api'
import BookingStatusFilter from '@/components/BookingStatusFilter.vue'
import ListPagination from '@/components/ListPagination.vue'
import { usePagedList } from '@/utils/usePagedList'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels, canIssueKey, isOverdue } from '@/services/bookingRules'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { formatDate } from '@/utils/time'

const bookings = useBookingsStore()
const rooms = useRoomsStore()
const now = ref(Date.now())

const busy = ref(false)
const error = ref('')
const { query, result, loading, error: listError, filter, go, reload } = usePagedList(
  ['roomId', 'date', 'status', 'overdue'],
  (values, signal) => api.bookingsPage(true, values, signal),
)
const status = computed({
  get: () => query.value.status ?? '',
  set: (value) => { void filter({ status: value || undefined }) },
})
const shown = computed(() => result.value.data)

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onUnmounted(() => clearInterval(timer))

async function update(id: string, action: 'issueKey' | 'returnKey' | 'cancel') {
  busy.value = true
  error.value = ''
  try {
    await bookings.update(id, action)
    reload()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not update the booking.'
  } finally {
    now.value = Date.now()
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">Bookings &amp; Keys</h1>
    <div class="filters">
      <BookingStatusFilter v-model="status" />
      <label class="field"><span>Room</span>
        <select class="control" :value="query.roomId ?? ''" @change="filter({ roomId: ($event.target as HTMLSelectElement).value || undefined })">
          <option value="">All rooms</option>
          <option v-for="room in rooms.rooms" :key="room.id" :value="room.id">{{ room.name }}</option>
        </select>
      </label>
      <label class="field"><span>Date</span>
        <input class="control" type="date" :value="query.date ?? ''" @change="filter({ date: ($event.target as HTMLInputElement).value || undefined })" />
      </label>
      <label class="filter"><input type="checkbox" :checked="query.overdue === 'true'"
        @change="filter({ overdue: ($event.target as HTMLInputElement).checked ? 'true' : undefined })" /> Overdue keys only</label>
    </div>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <LoadFeedback v-if="loading || rooms.loading || listError || rooms.error"
      :loading="loading || rooms.loading" :error="listError || rooms.error" label="Loading bookings…"
      @retry="reload(); rooms.load()" />
    <ul v-else-if="shown.length" class="list">
      <li v-for="booking in shown" :key="booking.id" class="card">
        <div class="grow">
          <strong>{{ booking.title }}</strong>
          <p class="muted">{{ booking.organizerName }} · {{ rooms.byId(booking.roomId)?.name }} · {{ formatDate(booking.date) }}, {{ booking.start }} – {{ booking.end }}</p>
          <span class="badge" :class="isOverdue(booking, now) ? 'badge-pending' : 'badge-confirmed'">
            {{ isOverdue(booking, now) ? 'Overdue' : bookingLabels[booking.status] }}
          </span>
        </div>
        <button v-if="booking.status === 'CONFIRMED'" class="btn btn-sm btn-danger" type="button" :disabled="busy" @click="update(booking.id, 'cancel')">Cancel</button>
        <button v-if="canIssueKey(booking, now)" class="btn btn-sm btn-primary" type="button" :disabled="busy" @click="update(booking.id, 'issueKey')">Issue key</button>
        <button v-if="booking.status === 'KEY_ISSUED'" class="btn btn-sm btn-confirm" type="button" :disabled="busy" @click="update(booking.id, 'returnKey')">Return key</button>
      </li>
    </ul>
    <p v-else class="card empty">No bookings match</p>
    <ListPagination v-if="!loading && !listError" v-bind="result" @change="go" />
  </div>
</template>

<style scoped>
.filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin-block: 16px; }
.filter { display: inline-flex; align-items: center; gap: 8px; margin: 16px 0; }
.list { list-style: none; padding: 0; display: grid; gap: 12px; }
li { display: flex; align-items: center; gap: 10px; padding: 16px 18px; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.grow p { margin: 4px 0; }
</style>
