<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { api } from '@/api'
import ListPagination from '@/components/ListPagination.vue'
import { usePagedList } from '@/utils/usePagedList'
import { CheckCircle2, Clock, DoorOpen, MapPin, Monitor, Search, SlidersHorizontal, Users, X } from 'lucide-vue-next'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { CAPACITY_OPTIONS, END_OPTIONS, START_OPTIONS, campusInstant, campusSlot, toHHmm, toMinutes, todayISO } from '@/utils/time'

const rooms = useRoomsStore()
const bookings = useBookingsStore()
const search = ref('')
const mode = ref<'all' | 'now' | 'time'>('all')
const date = ref(todayISO())
const start = ref('10:00')
const end = ref('11:00')
const now = ref(new Date())

const draft = ref({ capacity: 0, floor: '', facility: '' })
const dialog = ref<HTMLDialogElement>()
const modes = [
  { id: 'all', label: 'All rooms', icon: undefined },
  { id: 'now', label: 'Available now', icon: CheckCircle2 },
  { id: 'time', label: 'Available at selected time', icon: Clock },
] as const

const scheduleDate = computed(() => mode.value === 'time' ? date.value : campusSlot(now.value).date)
const scheduleLoading = computed(() => bookings.scheduleLoading[scheduleDate.value] ?? false)
const scheduleError = computed(() => bookings.scheduleErrors[scheduleDate.value] ?? '')
const floors = computed(() => Array.from(new Set(rooms.rooms.map((room) => room.floor))))
const facilities = computed(() => Array.from(new Set(rooms.rooms.flatMap((room) => room.amenities))).sort())
const validTime = computed(() => !!date.value && toMinutes(end.value) > toMinutes(start.value))
const { query, result, loading, error, filter, go, reload } = usePagedList(
  ['search', 'minCapacity', 'location', 'facility', 'availability', 'date', 'start', 'end'],
  (values, signal) => {
    const { availability, date, start, end, ...server } = values
    if (availability === 'now') {
      const now = Date.now()
      return api.roomsPage({ ...server, startTime: new Date(now).toISOString(), endTime: new Date(now + 1).toISOString() }, signal)
    }
    if (availability === 'time' && date && start && end) {
      const from = campusInstant(date, start)
      const to = campusInstant(date, end)
      if (Number.isFinite(from.getTime()) && to > from) {
        return api.roomsPage({ ...server, startTime: from.toISOString(), endTime: to.toISOString() }, signal)
      }
    }
    return api.roomsPage(server, signal)
  },
)
const filters = computed(() => ({ capacity: Number(query.value.minCapacity) || 0, floor: query.value.location ?? '', facility: query.value.facility ?? '' }))
const hasFilters = computed(() => !!(filters.value.capacity || filters.value.floor || filters.value.facility))

watch(query, (values) => {
  search.value = values.search ?? ''
  mode.value = values.availability === 'now' || values.availability === 'time' ? values.availability : 'all'
  date.value = values.date ?? todayISO()
  start.value = values.start ?? '10:00'
  end.value = values.end ?? '11:00'
}, { immediate: true })
watch(scheduleDate, (value) => { void bookings.loadSchedule(value) }, { immediate: true })

let timer: ReturnType<typeof setInterval>
onMounted(() => { timer = setInterval(() => { now.value = new Date() }, 30_000) })
onUnmounted(() => clearInterval(timer))

function roomStatus(roomId: string) {
  if (!bookings.hasSchedule(scheduleDate.value)) {
    return { available: undefined, message: scheduleLoading.value ? 'Checking availability…' : 'Availability unknown' }
  }
  if (mode.value === 'time' && validTime.value) {
    const available = bookings.isFree(roomId, date.value, start.value, end.value)
    return { available, message: available ? start.value + ' – ' + end.value + ' available' : 'Unavailable at the selected time' }
  }

  const current = campusSlot(now.value)
  const minute = toMinutes(current.time)
  let nextFree = minute
  for (const booking of bookings.forRoomOnDate(roomId, current.date)) {
    const first = toMinutes(booking.start)
    const last = toMinutes(booking.end)
    if (last <= nextFree) continue
    if (first > nextFree) {
      return nextFree === minute
        ? { available: true, message: 'Available until ' + booking.start }
        : { available: false, message: 'Next available at ' + toHHmm(nextFree) }
    }
    nextFree = last
  }
  return nextFree === minute
    ? { available: true, message: 'No more bookings today' }
    : { available: false, message: 'Next available at ' + toHHmm(nextFree) }
}

const shown = computed(() => result.value.data.map((room) => ({ room, status: roomStatus(room.id) })))

function syncSearch() {
  void filter({ search: search.value.trim() || undefined })
}

function syncAvailability(next = mode.value) {
  mode.value = next
  void filter({
    availability: next === 'all' ? undefined : next,
    date: next === 'time' ? date.value : undefined,
    start: next === 'time' ? start.value : undefined,
    end: next === 'time' ? end.value : undefined,
  })
}

function openFilters() {
  draft.value = { ...filters.value }
  dialog.value?.showModal()
}

function applyFilters() {
  void filter({ minCapacity: draft.value.capacity ? String(draft.value.capacity) : undefined, location: draft.value.floor || undefined, facility: draft.value.facility || undefined })
  dialog.value?.close()
}

function clearFilters() {
  void filter({ search: undefined, minCapacity: undefined, location: undefined, facility: undefined, availability: undefined, date: undefined, start: undefined, end: undefined })
  dialog.value?.close()
}

function bookRoom(id: string) {
  const selectedTime = mode.value === 'time' && validTime.value
  return {
    name: 'book',
    query: selectedTime ? { room: id, date: date.value, start: start.value, end: end.value } : { room: id },
  }
}

function retry() {
  reload()
  void bookings.loadSchedule(scheduleDate.value)
}
</script>

<template>
  <div class="page catalogue">
    <div class="page-heading">
      <div>
        <h1 class="page-title">Find a room</h1>
        <p class="page-sub">Find the right space for your next meeting.</p>
      </div>
      <p v-if="!loading && !error && (mode !== 'time' || validTime)" class="muted count" aria-live="polite">{{ result.total }} rooms</p>
    </div>

    <section class="card toolbar" aria-label="Search and filters">
      <form role="search" class="search-row" @submit.prevent="syncSearch">
        <label class="control search-box">
          <Search :size="19" aria-hidden="true" />
          <input v-model="search" type="search" aria-label="Search rooms"
            placeholder="Search rooms or locations" @change="syncSearch" />
        </label>
        <button class="btn filter-button" type="button" :aria-description="hasFilters ? 'Room filters applied' : undefined" @click="openFilters">
          <SlidersHorizontal :size="18" aria-hidden="true" /> Filters<span v-if="hasFilters" class="filter-dot" aria-hidden="true" />
        </button>
      </form>
      <div class="availability-filters" role="group" aria-label="Availability filters">
        <button v-for="option in modes" :key="option.id" class="btn chip" type="button"
          :class="{ 'btn-primary': mode === option.id }" :aria-pressed="mode === option.id" @click="syncAvailability(option.id)">
          <component :is="option.icon" v-if="option.icon" :size="17" aria-hidden="true" />
          <span v-if="option.id === 'time'"><span class="wide-label">{{ option.label }}</span><span class="short-label">By time</span></span>
          <span v-else>{{ option.label }}</span>
        </button>
      </div>
      <div v-if="mode === 'time'" class="time-filter">
        <label class="field"><span>Date</span><input v-model="date" @change="syncAvailability()" class="control" type="date" required /></label>
        <div class="field"><label for="availability-start">Start</label><select id="availability-start" v-model="start" @change="syncAvailability()" class="control"><option v-for="time in START_OPTIONS" :key="time">{{ time }}</option></select></div>
        <div class="field"><label for="availability-end">End</label><select id="availability-end" v-model="end" @change="syncAvailability()" class="control" :aria-invalid="!validTime"><option v-for="time in END_OPTIONS" :key="time">{{ time }}</option></select></div>
        <p v-if="!validTime" class="alert" role="alert">{{ date ? 'End time must be after start time' : 'Choose a date.' }}</p>
      </div>
    </section>

    <LoadFeedback v-if="scheduleError && !loading && !error" :loading="false" :error="'Room availability could not be loaded. The room list is still available.'"
      label="Loading room availability…" @retry="bookings.loadSchedule(scheduleDate)" />
    <LoadFeedback v-if="loading || error" :loading="loading" :error="error" label="Loading rooms…" @retry="retry" />
    <div v-else-if="shown.length && (mode !== 'time' || validTime)" class="room-grid">
      <article v-for="{ room, status } in shown" :key="room.id" class="card room-card">
        <div class="room-heading">
          <span class="room-icon"><DoorOpen :size="22" aria-hidden="true" /></span>
          <div>
            <h2><RouterLink :to="{ name: 'room-detail', params: { id: room.id } }">{{ room.name }}</RouterLink></h2>
            <p class="detail-line muted"><MapPin :size="15" aria-hidden="true" /> {{ room.floor }}</p>
          </div>
          <span class="badge" :class="status.available ? 'badge-confirmed' : 'badge-pending'">
            <CheckCircle2 v-if="status.available" :size="15" aria-hidden="true" />
            <Clock v-else :size="15" aria-hidden="true" />
            {{ status.available === undefined ? 'Availability unknown' : status.available ? 'Available' : 'In use' }}
          </span>
        </div>
        <div class="room-info">
          <p class="detail-line"><Users :size="17" aria-hidden="true" /> {{ room.capacity }} seats</p>
          <p v-if="room.amenities.length" class="detail-line"><Monitor :size="17" aria-hidden="true" /> {{ room.amenities.join(', ') }}</p>
          <p class="detail-line availability" :class="{ occupied: !status.available }"><Clock :size="17" aria-hidden="true" /> {{ status.message }}</p>
        </div>
        <RouterLink class="btn" :class="{ 'btn-primary': status.available }" :to="bookRoom(room.id)">
          {{ status.available ? 'Book room' : 'View available times' }}
        </RouterLink>
      </article>
    </div>
    <div v-else-if="mode !== 'time' || validTime" class="card empty">
      <strong>{{ result.total > 0 ? 'No rooms on this page' : Object.keys(query).some(key => key !== 'page' && key !== 'limit') ? 'No rooms match these filters' : 'No active rooms' }}</strong>
      <button class="btn" type="button" @click="clearFilters">Show all rooms</button>
    </div>

    <ListPagination v-if="!loading && !error" v-bind="result" @change="go" />
    <dialog ref="dialog" class="card filter-dialog" aria-labelledby="filter-title">
      <form class="filter-form" @submit.prevent="applyFilters">
        <div class="filter-heading">
          <h2 id="filter-title">Filter rooms</h2>
          <button class="btn close" type="button" aria-label="Close filters" @click="dialog?.close()"><X :size="18" /></button>
        </div>
        <div class="field"><label for="room-capacity-filter">Minimum capacity</label><select id="room-capacity-filter" v-model.number="draft.capacity" class="control"><option :value="0">Any capacity</option><option v-for="count in CAPACITY_OPTIONS" :key="count" :value="count">{{ count }} seats</option></select></div>
        <div class="field"><label for="room-floor-filter">Floor</label><select id="room-floor-filter" v-model="draft.floor" class="control"><option value="">All floors</option><option v-for="floor in floors" :key="floor">{{ floor }}</option></select></div>
        <div class="field"><label for="room-facility-filter">Facility</label><select id="room-facility-filter" v-model="draft.facility" class="control"><option value="">Any facility</option><option v-for="facility in facilities" :key="facility">{{ facility }}</option></select></div>
        <div class="filter-actions">
          <button type="button" class="btn" @click="clearFilters">Clear all filters</button>
          <button type="submit" class="btn btn-primary">Apply filters</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.catalogue { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; }
.page-heading, .filter-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
.page-heading > div { min-width: 0; }
.count { flex: none; font-size: 13px; padding-bottom: 2px; }
.toolbar { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 16px; }
.search-row { display: flex; gap: 10px; }
.search-box { flex: 1; min-width: 0; }
.filter-button { flex: none; }
.filter-dot { width: 6px; height: 6px; background: var(--navy-700); border-radius: 50%; }
.availability-filters { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { border-radius: 999px; border-color: var(--line); }
.short-label { display: none; }
.time-filter { display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.time-filter .alert { grid-column: 1 / -1; }
.room-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.room-card { display: grid; gap: 14px; padding: 16px; }
.room-heading { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 10px; }
.room-icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; color: var(--navy-700); background: var(--blue-50); }
.room-heading h2 { font-size: 17px; overflow-wrap: anywhere; }
.room-heading h2 a:hover { text-decoration: underline; }
.room-heading .badge { gap: 4px; min-height: 26px; white-space: nowrap; }
.detail-line { display: flex; align-items: flex-start; gap: 6px; font-size: 14px; }
.detail-line svg { flex: none; margin-top: 2px; }
.room-info { display: grid; align-content: start; gap: 4px; padding-top: 12px; border-top: 1px solid var(--line); }
.availability { color: var(--green-600); }
.occupied { color: var(--amber-600); }
.filter-dialog { width: min(440px, calc(100% - 32px)); padding: 20px; }
.filter-dialog::backdrop { background: rgb(20 35 59 / 46%); }
.filter-form { display: grid; gap: 14px; }
.filter-heading { align-items: center; }
.filter-heading h2 { font-size: 19px; }
.close { width: 44px; padding: 0; }
.filter-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.empty .btn { margin-top: 12px; }
@media (max-width: 950px) { .room-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) {
  .catalogue { gap: 16px; }
  .room-grid { grid-template-columns: minmax(0, 1fr); }
  .toolbar, .room-card { padding: 12px; }
  .count { font-size: 12px; }
  .wide-label { display: none; }
  .short-label { display: inline; }
  .chip { min-height: 44px; padding-inline: 10px; font-size: 12px; }
  .time-filter { grid-template-columns: 1fr 1fr; }
  .time-filter .field:first-child { grid-column: 1 / -1; }
  .filter-dialog { margin: auto 0 0; width: 100%; max-width: none; max-height: 85dvh; border-radius: 12px 12px 0 0; }
}
</style>
