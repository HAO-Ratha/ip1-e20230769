import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { BookingError, validateBookingTime } from '@/services/bookingRules'
import type { BookingTimeField } from '@/services/bookingRules'
import type { Booking, SearchCriteria } from '@/types'
import { addMinutes, nowMinutes, shiftDate, todayISO, toHHmm, toMinutes } from '@/utils/time'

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
  const errorField = ref<BookingTimeField>()
  const submitting = ref(false)

  const end = computed({
    get: () => addMinutes(criteria.start, criteria.durationMin),
    set: (time: string) => { criteria.durationMin = toMinutes(time) - toMinutes(criteria.start) },
  })
  const results = computed(() => bookings.roomsForSlot(criteria.date, criteria.start, end.value, criteria.capacity))
  const hasAvailableRooms = computed(() => results.value.some((result) => result.available))
  const selectedRoom = computed(() => (selectedRoomId.value ? rooms.byId(selectedRoomId.value) : undefined))

  function search() {
    clearError()
    try {
      validateBookingTime({ ...criteria, end: end.value }, Date.now())
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Check the booking time.'
      errorField.value = cause instanceof BookingError ? cause.field : undefined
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
    clearError()
    step.value = next
  }
  async function confirm() {
    if (!selectedRoomId.value || submitting.value) return
    clearError()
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
    clearError()
    criteria.date = defaultDate()
    criteria.start = defaultStart()
    criteria.durationMin = 60
  }

  function clearError() {
    error.value = ''
    errorField.value = undefined
  }

  return { step, criteria, end, results, hasAvailableRooms, selectedRoomId, selectedRoom, title, created, error, errorField, submitting, search, selectRoom, goTo, confirm, reset }
})
