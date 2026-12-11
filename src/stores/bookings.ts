import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { blocksRoom, bookingTime, overlapsBooking } from '@/services/bookingRules'
import { useAuthStore } from '@/stores/auth'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking, BookingInput, Tone } from '@/types'
import { DAY_END, DAY_START, todayISO, toMinutes } from '@/utils/time'

const TONES: Tone[] = ['blue', 'green', 'purple']
const pickTone = (s: string): Tone => TONES[[...s].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]
const byStart = (a: Booking, b: Booking) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)

export const useBookingsStore = defineStore('bookings', () => {
  const auth = useAuthStore()
  const roomsStore = useRoomsStore()

  const bookings = ref<Booking[]>([])
  const loading = ref(false)
  const error = ref('')
  const selectedDate = ref(todayISO())

  const active = computed(() => bookings.value.filter(blocksRoom))
  const mine = computed(() => bookings.value.filter((b) => b.organizerId === auth.user?.id).sort(byStart))
  const myToday = computed(() => mine.value.filter((b) => blocksRoom(b) && b.date === todayISO()))
  const myUpcoming = computed(() =>
    mine.value
      .filter((b) => blocksRoom(b) && bookingTime(b.date, b.end) > Date.now()),
  )

  const forRoomOnDate = (roomId: string, date: string) =>
    active.value.filter((b) => b.roomId === roomId && b.date === date).sort(byStart)

  const isFree = (roomId: string, date: string, start: string, end: string) =>
    !active.value.some((b) => b.roomId === roomId && overlapsBooking(b, { date, start, end }))

  function roomsForSlot(date: string, start: string, end: string, capacity: number) {
    return roomsStore.rooms
      .filter((room) => room.capacity >= capacity)
      .map((room) => ({ room, available: isFree(room.id, date, start, end) }))
      .sort((a, b) => Number(b.available) - Number(a.available) || a.room.capacity - b.room.capacity)
  }

  const availabilityToday = computed(() => {
    const total = roomsStore.rooms.length * (DAY_END - DAY_START)
    if (!total) return 0
    const booked = active.value
      .filter((b) => b.date === todayISO())
      .reduce((sum, b) => sum + Math.max(0, Math.min(toMinutes(b.end), DAY_END) - Math.max(toMinutes(b.start), DAY_START)), 0)
    return Math.round((1 - booked / total) * 100)
  })

  async function load() {
    if (loading.value) return
    loading.value = true
    error.value = ''
    try {
      bookings.value = await api.listBookings()
    } catch {
      error.value = 'Could not load bookings.'
    } finally {
      loading.value = false
    }
  }

  async function create(input: BookingInput): Promise<Booking> {
    if (!auth.user) throw new Error('Sign in first.')
    const booking: Booking = {
      ...input,
      id: crypto.randomUUID(),
      organizerId: auth.user.id,
      organizerName: auth.user.name,
      status: 'CONFIRMED',
      tone: pickTone(input.title),
    }
    const created = await api.createBooking(booking)
    bookings.value.push(created)
    return created
  }

  async function update(id: string, action: 'cancel' | 'issueKey' | 'returnKey') {
    if (!auth.user) throw new Error('Sign in first.')
    const updated = await api.updateBooking(id, action, auth.user)
    const index = bookings.value.findIndex((b) => b.id === id)
    if (index !== -1) bookings.value[index] = updated
  }

  return {
    bookings, loading, error, selectedDate, mine, myToday, myUpcoming, availabilityToday,
    forRoomOnDate, roomsForSlot, load, create,
    update,
  }
})
