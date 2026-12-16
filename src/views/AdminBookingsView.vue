<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels, canIssueKey, isOverdue } from '@/services/bookingRules'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { formatDate } from '@/utils/time'

const bookings = useBookingsStore()
const rooms = useRoomsStore()
const now = ref(Date.now())
const overdueOnly = ref(false)
const busy = ref(false)
const error = ref('')
const shown = computed(() => bookings.bookings
  .filter((booking) => !overdueOnly.value || isOverdue(booking, now.value))
  .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start)))

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  void bookings.load()
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onUnmounted(() => clearInterval(timer))

async function update(id: string, action: 'issueKey' | 'returnKey' | 'cancel') {
  busy.value = true
  error.value = ''
  try {
    await bookings.update(id, action)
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
    <label class="filter"><input v-model="overdueOnly" type="checkbox" /> Overdue keys only</label>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <LoadFeedback v-if="bookings.loading || rooms.loading || bookings.error || rooms.error"
      :loading="bookings.loading || rooms.loading" :error="bookings.error || rooms.error" label="Loading bookings…"
      @retry="bookings.load(); rooms.load()" />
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
    <p v-else class="card empty">{{ overdueOnly ? 'No overdue keys' : 'No bookings' }}</p>
  </div>
</template>

<style scoped>
.filter { display: inline-flex; align-items: center; gap: 8px; margin: 16px 0; }
.list { list-style: none; padding: 0; display: grid; gap: 12px; }
li { display: flex; align-items: center; gap: 10px; padding: 16px 18px; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.grow p { margin: 4px 0; }
</style>
