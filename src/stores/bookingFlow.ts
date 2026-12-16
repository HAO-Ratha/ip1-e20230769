import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import { BookingError, validateBookingTime } from '@/services/bookingRules'
import type { BookingTimeField } from '@/services/bookingRules'
import type { Booking, SearchCriteria } from '@/types'
import { addMinutes, nowMinutes, shiftDate, todayISO, toHHmm, toMinutes } from '@/utils/time'

export type FlowStep = 1 | 2 | 3 | 4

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

  const step = ref<FlowStep>(1)
  const criteria = reactive<SearchCriteria>({ date: defaultDate(), start: defaultStart(), durationMin: 60, capacity: 10 })
  const selectedRoomId = ref<string | null>(null)
  const title = ref('')
  const created = ref<Booking | null>(null)
  const error = ref('')
  const errorField = ref<BookingTimeField>()
  const submitting = ref(false)
  const timeFirst = ref(false)

  const end = computed({
    get: () => addMinutes(criteria.start, criteria.durationMin),
    set: (time: string) => { criteria.durationMin = toMinutes(time) - toMinutes(criteria.start) },
  })
  const results = computed(() => timeFirst.value
    ? bookings.roomsForSlot(criteria.date, criteria.start, end.value, criteria.capacity)
    : rooms.rooms.map((room) => ({ room, available: bookings.isFree(room.id, criteria.date, criteria.start, end.value) })))
  const selectedRoom = computed(() => selectedRoomId.value ? rooms.byId(selectedRoomId.value) : undefined)

  function clearError() {
    error.value = ''
    errorField.value = undefined
  }

  function validTime() {
    try {
      validateBookingTime({ ...criteria, end: end.value }, Date.now())
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Check the booking time.'
      errorField.value = cause instanceof BookingError ? cause.field : undefined
      return false
    }
  }

  function search() {
    clearError()
    selectedRoomId.value = null
    created.value = null
    title.value = ''
    step.value = 1
    timeFirst.value = validTime()
  }

  function selectRoom(id: string) {
    selectedRoomId.value = id
    const room = rooms.byId(id)
    if (room && !timeFirst.value) criteria.capacity = Math.min(criteria.capacity, room.capacity)
  }

  function goTo(next: FlowStep) {
    clearError()
    step.value = next
  }

  function review() {
    clearError()
    if (!selectedRoom.value || !validTime()) return
    if (criteria.capacity > selectedRoom.value.capacity) {
      error.value = 'Choose a room with enough seats.'
      return
    }
    if (bookings.isFree(selectedRoom.value.id, criteria.date, criteria.start, end.value) === false) {
      error.value = 'Room is already booked for this time'
      return
    }
    step.value = 3
  }

  async function confirm() {
    if (!selectedRoom.value || submitting.value || title.value.trim().length < 3) return
    clearError()
    submitting.value = true
    try {
      created.value = await bookings.create({
        roomId: selectedRoom.value.id,
        title: title.value.trim(),
        date: criteria.date,
        start: criteria.start,
        end: end.value,
      })
      step.value = 4
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Could not confirm the booking.'
    } finally {
      submitting.value = false
    }
  }

  function reset() {
    step.value = 1
    selectedRoomId.value = null
    title.value = ''
    created.value = null
    timeFirst.value = false
    clearError()
    criteria.date = defaultDate()
    criteria.start = defaultStart()
    criteria.durationMin = 60
    criteria.capacity = 10
  }

  return { step, criteria, end, results, selectedRoom, title, created, error, errorField, submitting, timeFirst, search, selectRoom, goTo, review, confirm, reset }
})
