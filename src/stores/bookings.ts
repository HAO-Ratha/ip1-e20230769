import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api'
import type { BookingAction, BusySlot } from '@/api'
import { blocksRoom, bookingTime } from '@/services/bookingRules'
import { useAuthStore } from '@/stores/auth'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking, BookingInput } from '@/types'
import { DAY_END, DAY_START, todayISO, toMinutes } from '@/utils/time'

const byStart = (a: Booking, b: Booking) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)

export const useBookingsStore = defineStore('bookings', () => {
  const auth = useAuthStore()
  const roomsStore = useRoomsStore()

  const bookings = ref<Booking[]>([])
  const loading = ref(false)
  const error = ref('')
  const selectedDate = ref(todayISO())
  const schedules = ref<Record<string, BusySlot[]>>({})
  const scheduleErrors = ref<Record<string, string>>({})
  const scheduleLoading = ref<Record<string, boolean>>({})
  const scheduleRequests = new Map<string, AbortController>()
  let session = 0

  const mine = computed(() => bookings.value.filter((b) => b.organizerId === auth.user?.id).sort(byStart))
  const myToday = computed(() => mine.value.filter((b) => blocksRoom(b) && b.date === todayISO()))
  const myUpcoming = computed(() =>
    mine.value
      .filter((b) => blocksRoom(b) && bookingTime(b.endDate ?? b.date, b.end) > Date.now()),
  )

  const forRoomOnDate = (roomId: string, date: string) =>
    (schedules.value[date] ?? []).filter((slot) => slot.roomId === roomId)
      .sort((a, b) => a.start.localeCompare(b.start))

  const hasSchedule = (date: string) => schedules.value[date] !== undefined && !scheduleErrors.value[date]
  const isFree = (roomId: string, date: string, start: string, end: string) =>
    hasSchedule(date)
      ? !forRoomOnDate(roomId, date).some((slot) => slot.start < end && slot.end > start)
      : undefined

  function roomsForSlot(date: string, start: string, end: string, capacity: number) {
    return roomsStore.rooms
      .filter((room) => room.capacity >= capacity)
      .map((room) => ({ room, available: isFree(room.id, date, start, end) }))
      .sort((a, b) => Number(b.available) - Number(a.available) || a.room.capacity - b.room.capacity)
  }

  const availabilityToday = computed(() => {
    const total = roomsStore.rooms.length * (DAY_END - DAY_START)
    const today = todayISO()
    if (!total || !schedules.value[today] || scheduleErrors.value[today]) return null
    const booked = schedules.value[today]
      .filter((slot) => roomsStore.byId(slot.roomId))
      .reduce((sum, b) => sum + Math.max(0, Math.min(toMinutes(b.end), DAY_END) - Math.max(toMinutes(b.start), DAY_START)), 0)
    return Math.round((1 - booked / total) * 100)
  })

  async function load() {
    if (!auth.user || loading.value) return
    const currentSession = session
    loading.value = true
    error.value = ''
    try {
      const rows = await api.listBookings(auth.user.role === 'ADMIN')
      if (session === currentSession) bookings.value = rows
    } catch (cause) {
      if (session === currentSession) error.value = cause instanceof Error ? cause.message : 'Could not load bookings.'
    } finally {
      if (session === currentSession) loading.value = false
    }
  }

  async function loadSchedule(date: string, refresh = false) {
    if (!date || !auth.user) return
    const previous = scheduleRequests.get(date)
    if (previous && !refresh) return
    previous?.abort()
    const controller = new AbortController()
    scheduleRequests.set(date, controller)
    const currentSession = session
    scheduleLoading.value[date] = true
    scheduleErrors.value[date] = ''
    try {
      const slots = await api.schedule(date, controller.signal)
      if (session === currentSession && !controller.signal.aborted) schedules.value[date] = slots
    } catch (cause) {
      if (session === currentSession && !controller.signal.aborted) {
        scheduleErrors.value[date] = cause instanceof Error ? cause.message : 'Could not load room availability.'
      }
    } finally {
      if (scheduleRequests.get(date) === controller) {
        scheduleRequests.delete(date)
        scheduleLoading.value[date] = false
      }
    }
  }

  async function create(input: BookingInput): Promise<Booking> {
    if (!auth.user) throw new Error('Sign in first.')
    const currentSession = session
    const created = await api.createBooking(input)
    if (session === currentSession) {
      bookings.value.unshift(created)
      await loadSchedule(created.date, true)
    }
    return created
  }

  async function update(id: string, action: BookingAction) {
    if (!auth.user) throw new Error('Sign in first.')
    const currentSession = session
    const updated = await api.updateBooking(id, action)
    if (session !== currentSession) return
    const index = bookings.value.findIndex((b) => b.id === id)
    if (index !== -1) bookings.value[index] = { ...updated, organizerName: updated.organizerName || bookings.value[index].organizerName }
    await loadSchedule(updated.date, true)
    if (updated.endDate && updated.endDate !== updated.date) await loadSchedule(updated.endDate, true)
  }

  function clear() {
    session++
    for (const controller of scheduleRequests.values()) controller.abort()
    scheduleRequests.clear()
    bookings.value = []
    loading.value = false
    error.value = ''
    schedules.value = {}
    scheduleErrors.value = {}
    scheduleLoading.value = {}
  }

  return {
    bookings, loading, error, selectedDate, mine, myToday, myUpcoming, availabilityToday,
    forRoomOnDate, isFree, roomsForSlot, load, create, update, clear,
    loadSchedule, hasSchedule, scheduleErrors, scheduleLoading,
  }
})
