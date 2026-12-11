<script setup lang="ts">
import { ref } from 'vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { bookingLabels, canCancel } from '@/services/bookingRules'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { formatDate } from '@/utils/time'

const auth = useAuthStore()
const bookings = useBookingsStore()
const rooms = useRoomsStore()
const error = ref('')
const saving = ref(false)

async function cancel(id: string) {
  saving.value = true
  error.value = ''
  try {
    await bookings.update(id, 'cancel')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not cancel the booking.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">My Bookings</h1>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <LoadFeedback v-if="bookings.loading || rooms.loading || bookings.error || rooms.error"
      :loading="bookings.loading || rooms.loading" :error="bookings.error || rooms.error" label="Loading bookings…"
      @retry="bookings.load(); rooms.load()" />
    <div v-else class="card list">
      <table v-if="bookings.mine.length" role="table" aria-label="My bookings">
        <thead role="rowgroup"><tr role="row"><th role="columnheader">Title</th><th role="columnheader">Room</th><th role="columnheader">When</th><th role="columnheader">Status</th><th role="columnheader">Actions</th></tr></thead>
        <tbody role="rowgroup">
          <tr v-for="b in bookings.mine" :key="b.id" role="row">
            <td role="cell"><strong>{{ b.title }}</strong></td>
            <td role="cell">{{ rooms.byId(b.roomId)?.name }}</td>
            <td role="cell">{{ formatDate(b.date) }}, {{ b.start }} – {{ b.end }}</td>
            <td role="cell"><span class="badge" :class="b.status === 'KEY_ISSUED' ? 'badge-pending' : 'badge-confirmed'">{{ bookingLabels[b.status] }}</span></td>
            <td class="end" role="cell"><button v-if="auth.user && canCancel(b, auth.user, Date.now())" class="btn btn-sm btn-danger" type="button" :disabled="saving" @click="cancel(b.id)">Cancel booking</button></td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty"><strong>No bookings yet</strong><RouterLink class="btn btn-primary" to="/book">Book a room</RouterLink></div>
    </div>
  </div>
</template>

<style scoped>
.list { margin-top: 24px; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 650px; }
th { text-align: left; font-size: 13px; color: var(--muted); font-weight: 600; }
th, td { padding: 14px 18px; border-bottom: 1px solid var(--line); }
tr:last-child td { border-bottom: 0; }
.end { text-align: right; }
.empty .btn { margin-top: 12px; }
@media (max-width: 760px) {
  table, tbody { display: block; min-width: 0; }
  thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  tbody tr { display: grid; gap: 4px; padding: 14px; border-bottom: 1px solid var(--line); }
  tbody tr:last-child { border-bottom: 0; }
  td { padding: 0; border: 0; overflow-wrap: anywhere; }
  .end { text-align: left; }
  .end .btn { margin-top: 6px; }
}
</style>
