import { BookingError, changeBooking, validateNewBooking } from '@/services/bookingRules'
import type { Booking, Room, User } from '@/types'
import { shiftDate, todayISO } from '@/utils/time'

type BookingFixture = Pick<Booking, 'id' | 'roomId' | 'title' | 'start' | 'end' | 'tone'> & {
  dayOffset: number
  organizer: string
  status?: Booking['status']
}

interface MockData {
  rooms: Room[]
  bookings: Booking[]
}

let data: Promise<MockData> | undefined

async function readFixtures(): Promise<MockData> {
  const response = await fetch(`${import.meta.env.BASE_URL}mock/fixtures.json`)
  if (!response.ok) throw new Error('Could not load the booking demo data.')

  const fixtures: { rooms: Room[]; bookings: BookingFixture[] } = await response.json()
  const today = todayISO()
  const bookings = fixtures.bookings.map(({ dayOffset, organizer, status = 'CONFIRMED', ...fixture }) => {
    const date = shiftDate(today, dayOffset)
    return {
      ...fixture,
      date,
      status,
      organizerId: `u-${organizer.toLowerCase()}`,
      organizerName: organizer,
      keyIssuedAt: status === 'KEY_ISSUED' ? new Date(`${date}T${fixture.start}`).toISOString() : undefined,
    }
  })
  return { rooms: fixtures.rooms, bookings }
}

function loadData(): Promise<MockData> {
  return data ??= readFixtures().catch((error: unknown) => {
    data = undefined
    throw error
  })
}

const delay = <T>(value: T, ms = 120): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms))

// A reload reads the local fixtures again and resets the in-memory bookings.
export const api = {
  async listRooms() {
    return delay((await loadData()).rooms)
  },
  async listBookings() {
    return delay((await loadData()).bookings)
  },
  async createBooking(booking: Booking) {
    const db = await loadData()
    if (!db.rooms.some((room) => room.id === booking.roomId)) {
      throw new BookingError(400, 'Room is not available for booking')
    }
    validateNewBooking(booking, db.bookings, Date.now())
    db.bookings.push(booking)
    return delay(booking)
  },
  async updateBooking(id: string, action: 'cancel' | 'issueKey' | 'returnKey', user: User) {
    const db = await loadData()
    const index = db.bookings.findIndex((booking) => booking.id === id)
    if (index === -1) throw new BookingError(404, 'Booking not found')
    const updated = changeBooking(db.bookings[index], action, user, Date.now())
    db.bookings[index] = updated
    return delay(updated)
  },
}
