import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { validateBookingTime } from '@/services/bookingRules'
import type { Booking, SearchCriteria } from '@/types'
import { addMinutes, nowMinutes, shiftDate, todayISO, toHHmm } from '@/utils/time'

export type FlowStep = 2 | 3 | 4 | 5 | 6
export const STEP_LABELS = ['Sign in', 'Search rooms', 'Check times', 'Enter title', 'Confirm', 'View booking'] as const

function defaultStart(): string {
  const next = Math.ceil((nowMinutes() + 1) / 30) * 30
  return next < 8 * 60 ? '08:00' : next > 17 * 60 + 30 ? '09:00' : toHHmm(next)
}

function defaultDate(): string {
  const today = todayISO()
  return nowMinutes() >= 17 * 60 + 30 ? shiftDate(today, 1) : today
}

export const useBookingFlowStore = defineStore('bookingFlow', () => {
  const bookings = useBookingsStore()
  const rooms = useRoomsStore()

  const step = ref<FlowStep>(2)
  const criteria = reactive<SearchCriteria>({ date: defaultDate(), start: defaultStart(), durationMin: 60, capacity: 10 })
  const selectedRoomId = ref<string | null>(null)
  const title = ref('')
  const created = ref<Booking | null>(null)
  const error = ref('')
  const submitting = ref(false)

  const end = computed(() => addMinutes(criteria.start, criteria.durationMin))
  const results = computed(() => bookings.availableRooms(criteria.date, criteria.start, end.value, criteria.capacity))
  const selectedRoom = computed(() => (selectedRoomId.value ? rooms.byId(selectedRoomId.value) : undefined))

  function search() {
    error.value = ''
    try {
      validateBookingTime({ ...criteria, end: end.value }, Date.now())
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Check the booking time.'
      step.value = 2
      return
    }
    selectedRoomId.value = null
    step.value = 3
  }
  function selectRoom(id: string) {
    selectedRoomId.value = id
    step.value = 4
  }
  function goTo(next: FlowStep) {
    error.value = ''
    step.value = next
  }
  async function confirm() {
    if (!selectedRoomId.value || submitting.value) return
    error.value = ''
    submitting.value = true
    try {
      created.value = await bookings.create({
        roomId: selectedRoomId.value, title: title.value.trim(),
        date: criteria.date, start: criteria.start, end: end.value,
      })
      step.value = 6
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Could not confirm the booking.'
    } finally {
      submitting.value = false
    }
  }
  function reset() {
    step.value = 2
    selectedRoomId.value = null
    title.value = ''
    created.value = null
    error.value = ''
    criteria.date = defaultDate()
    criteria.start = defaultStart()
  }

  return { step, criteria, end, results, selectedRoomId, selectedRoom, title, created, error, submitting, search, selectRoom, goTo, confirm, reset }
})
