<script setup lang="ts">
import RoomPhoto from '@/components/RoomPhoto.vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronDown, Layers, Users } from 'lucide-vue-next'
import DateNavigator from '@/components/DateNavigator.vue'
import LoadFeedback from '@/components/LoadFeedback.vue'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import type { BusySlot } from '@/api'
import { DAY_END, DAY_START, nowMinutes, toHHmm, toMinutes, todayISO } from '@/utils/time'

const SPAN = DAY_END - DAY_START
const bookings = useBookingsStore()
const rooms = useRoomsStore()
watch(() => bookings.selectedDate, (date) => { void bookings.loadSchedule(date) }, { immediate: true })
const tab = ref<'schedule' | 'list'>('schedule')
const hours = Array.from({ length: 11 }, (_, i) => ({ label: `${String(8 + i).padStart(2, '0')}:00`, left: i * 10 }))

const now = ref(nowMinutes())
let timer: ReturnType<typeof setInterval>
onMounted(() => { timer = setInterval(() => (now.value = nowMinutes()), 30_000) })
onBeforeUnmount(() => clearInterval(timer))

const nowPct = computed(() =>
  bookings.selectedDate === todayISO() && now.value >= DAY_START && now.value <= DAY_END
    ? (now.value - DAY_START) / SPAN : null,
)

function blockStyle(b: BusySlot) {
  const s = Math.max(toMinutes(b.start), DAY_START)
  const e = Math.min(toMinutes(b.end), DAY_END)
  return { left: `${((s - DAY_START) / SPAN) * 100}%`, width: `${((e - s) / SPAN) * 100}%` }
}
const inUseNow = (roomId: string) =>
  bookings.forRoomOnDate(roomId, todayISO()).some((b) => toMinutes(b.start) <= now.value && now.value < toMinutes(b.end))
</script>

<template>
  <section class="card sched">
    <div class="top">
      <div class="tabs" role="tablist">
        <button role="tab" :aria-selected="tab === 'schedule'" :class="{ on: tab === 'schedule' }" @click="tab = 'schedule'">Room Schedule</button>
        <button role="tab" :aria-selected="tab === 'list'" :class="{ on: tab === 'list' }" @click="tab = 'list'">Room List</button>
      </div>
      <label class="control filter">
        <Layers :size="18" />
        <select v-model="rooms.filterRoomId" aria-label="Filter by room">
          <option value="all">All Rooms</option>
          <option v-for="r in rooms.rooms" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
        <ChevronDown :size="16" />
      </label>
    </div>

    <template v-if="tab === 'schedule'">
      <div class="bar">
        <DateNavigator v-model="bookings.selectedDate" compact />
        <div class="seg" role="group" aria-label="View">
          <button class="on" type="button">Day</button>
          <button type="button" disabled title="Not built yet">Week</button>
          <button type="button" disabled title="Not built yet">Month</button>
        </div>
      </div>

      <LoadFeedback v-if="bookings.scheduleLoading[bookings.selectedDate] || bookings.scheduleErrors[bookings.selectedDate]"
        :loading="bookings.scheduleLoading[bookings.selectedDate]" :error="bookings.scheduleErrors[bookings.selectedDate]"
        label="Loading room schedule…" @retry="bookings.loadSchedule(bookings.selectedDate)" />
      <div v-else class="tl">
        <div class="row head">
          <div class="room-h">Meeting Room</div>
          <div class="hours">
            <span v-for="(h, i) in hours" :key="h.label"
              :class="{ first: i === 0, last: i === hours.length - 1 }" :style="{ left: h.left + '%' }">{{ h.label }}</span>
          </div>
        </div>
        <div class="body">
          <div v-if="nowPct !== null" class="now" :style="{ '--p': nowPct }"><span>{{ toHHmm(now) }}</span></div>
          <div v-for="room in rooms.visibleRooms" :key="room.id" class="row">
            <div class="room">
              <RoomPhoto :room-id="room.id" />
              <div><strong>{{ room.name }}</strong><p class="muted"><Users :size="14" /> {{ room.capacity }}</p></div>
            </div>
            <div class="track">
              <div v-for="b in bookings.forRoomOnDate(room.id, bookings.selectedDate).filter(slot => toMinutes(slot.start) < DAY_END && toMinutes(slot.end) > DAY_START)"
                :key="b.start + b.end" class="blk tone-blue" :style="blockStyle(b)">
                <strong>Reserved</strong><span>{{ b.start }} – {{ b.end }}</span>
              </div>
            </div>
          </div>
          <p v-if="!rooms.visibleRooms.length" class="empty">No rooms to show.</p>
        </div>
      </div>
    </template>

    <ul v-else class="list">
      <li v-for="room in rooms.visibleRooms" :key="room.id">
        <RoomPhoto :room-id="room.id" />
        <div class="grow">
          <strong>{{ room.name }}</strong>
          <p class="muted">{{ room.floor }} · {{ room.capacity }} seats · {{ room.amenities.join(', ') }}</p>
        </div>
        <span v-if="bookings.hasSchedule(todayISO())" class="badge" :class="inUseNow(room.id) ? 'badge-pending' : 'badge-confirmed'">{{ inUseNow(room.id) ? 'In use' : 'Free now' }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.sched { overflow: hidden; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 20px; border-bottom: 1px solid var(--line); }
.tabs { display: flex; gap: 28px; }
.tabs button { height: 56px; background: none; border: 0; border-bottom: 3px solid transparent; font-weight: 600; color: var(--muted); }
.tabs button.on { color: var(--navy-700); border-bottom-color: var(--navy-700); }
.filter { width: 210px; }
.bar { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; gap: 12px; flex-wrap: wrap; }
.seg { display: flex; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.seg button { height: 40px; padding: 0 20px; border: 0; background: var(--surface); font-weight: 600; }
.seg button.on { background: var(--blue-600); color: #fff; }
.seg button:disabled { color: #9aa6bd; cursor: not-allowed; }

.tl { overflow-x: auto; --room-col: 200px; }
.tl > * { min-width: 760px; }
.row { display: grid; grid-template-columns: var(--room-col) 1fr; border-top: 1px solid var(--line); }
.row.head { border-top: 0; }
.room-h { padding: 12px 20px; font-weight: 600; font-size: 14px; align-self: end; }
.hours { position: relative; height: 40px; }
.hours span { position: absolute; bottom: 8px; transform: translateX(-50%); font-size: 13px; color: #3b4866; }
.hours span.first { transform: none; }
.hours span.last { transform: translateX(-100%); }
.body { position: relative; }
.room { display: flex; align-items: center; gap: 12px; padding: 10px 20px; border-right: 1px solid var(--line); }
.room p { display: flex; align-items: center; gap: 4px; font-size: 13px; }
.track { position: relative; min-height: 66px; background-image: linear-gradient(to right, var(--line) 1px, transparent 1px); background-size: 10% 100%; }
.blk { position: absolute; top: 8px; bottom: 8px; padding: 6px 10px; border-radius: 8px; overflow: hidden; font-size: 13px; line-height: 1.25; }
.blk strong { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.blk span { color: #3b4866; font-size: 12px; white-space: nowrap; }
.tone-blue { background: var(--blue-100); } .tone-green { background: var(--green-100); } .tone-purple { background: var(--purple-100); }
.now { position: absolute; z-index: 2; top: 0; bottom: 0; left: calc(var(--room-col) + (100% - var(--room-col)) * var(--p)); width: 2px; background: var(--red-600); pointer-events: none; }
.now span { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: var(--red-600); color: #fff; font-size: 12px; font-weight: 700; padding: 2px 7px; border-radius: 6px; }
.list { list-style: none; margin: 0; padding: 8px 20px 16px; }
.list li { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--line); }
.list li:first-child { border-top: 0; }
.grow { flex: 1; }
@media (max-width: 600px) {
  .top { flex-wrap: wrap; padding: 0 12px 12px; }
  .tabs { gap: 16px; }
  .tabs button { height: 44px; }
  .filter { width: 100%; }
  .bar, .list { padding-inline: 12px; }
  .list li { gap: 8px; }
  .grow { min-width: 0; overflow-wrap: anywhere; }
}
</style>
