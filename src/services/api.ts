import { BookingError, changeBooking, validateNewBooking } from '@/services/bookingRules'
import type { Booking, BookingStatus, Room, User } from '@/types'
import { shiftDate, todayISO } from '@/utils/time'

const rooms: Room[] = [
  { id: 'a101', name: 'Room A101', capacity: 12, floor: 'Floor 1', amenities: ['Projector', 'Whiteboard'] },
  { id: 'a102', name: 'Room A102', capacity: 8, floor: 'Floor 1', amenities: ['TV screen'] },
  { id: 'b201', name: 'Room B201', capacity: 20, floor: 'Floor 2', amenities: ['Projector', 'Video call'] },
  { id: 'b202', name: 'Room B202', capacity: 10, floor: 'Floor 2', amenities: ['Whiteboard'] },
  { id: 'c301', name: 'Room C301', capacity: 30, floor: 'Floor 3', amenities: ['Projector', 'Video call', 'Stage'] },
  { id: 'c302', name: 'Room C302', capacity: 6, floor: 'Floor 3', amenities: ['TV screen'] },
  { id: 'd101', name: 'Room D101', capacity: 16, floor: 'Floor 4', amenities: ['Projector', 'Whiteboard'] },
  { id: 'd102', name: 'Room D102', capacity: 4, floor: 'Floor 4', amenities: ['Phone booth'] },
]

function seedBookings(): Booking[] {
  const today = todayISO()
  const tomorrow = shiftDate(today, 1)
  const yesterday = shiftDate(today, -1)
  const me = { organizerId: 'u-pisey', organizerName: 'Pisey' }
  const b = (id: string, roomId: string, title: string, date: string, start: string, end: string,
    tone: Booking['tone'], who = me, status: BookingStatus = 'CONFIRMED'): Booking =>
    ({ id, roomId, title, date, start, end, tone, status, ...who })
  return [
    { ...b('key-demo', 'a102', 'Practice key return', yesterday, '10:00', '11:00', 'green', { organizerId: 'u-sokha', organizerName: 'Sokha' }, 'KEY_ISSUED'), keyIssuedAt: new Date(yesterday + 'T10:00').toISOString() },
    b('s1', 'a101', 'Project Kickoff', today, '09:00', '10:30', 'blue', { organizerId: 'u-dara', organizerName: 'Dara' }),
    b('s2', 'a101', 'Team Sync', today, '14:00', '15:00', 'blue'),
    b('s3', 'a102', 'Data Review', today, '10:30', '12:00', 'green', { organizerId: 'u-nary', organizerName: 'Nary' }),
    b('s4', 'b201', 'Training: Spring Boot', today, '13:00', '15:00', 'purple', { organizerId: 'u-sokha', organizerName: 'Sokha' }),
    b('s5', 'b202', 'AMS Meeting', today, '09:00', '10:00', 'blue', { organizerId: 'u-dara', organizerName: 'Dara' }),
    b('s6', 'c301', 'Workshop: Data Visualization', today, '15:00', '17:00', 'purple'),
    b('p1', 'b201', 'Quarterly Review', tomorrow, '09:00', '11:00', 'blue', { organizerId: 'u-sokha', organizerName: 'Sokha' }),
    b('p2', 'c301', 'All-hands Prep', tomorrow, '13:00', '15:00', 'green', { organizerId: 'u-dara', organizerName: 'Dara' }),
    b('p3', 'd101', 'Vendor Demo', tomorrow, '10:00', '11:30', 'purple', { organizerId: 'u-nary', organizerName: 'Nary' }),
  ]
}

const db = { rooms, bookings: seedBookings() }
const delay = <T>(value: T, ms = 120): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms))

// In-memory adapter for the frontend demo. Reloading the page resets the fixtures.
export const api = {
  listRooms: () => delay(db.rooms),
  listBookings: () => delay(db.bookings),
  async createBooking(booking: Booking) {
    validateNewBooking(booking, db.bookings, Date.now())
    db.bookings.push(booking)
    return delay(booking)
  },
  async updateBooking(id: string, action: 'cancel' | 'issueKey' | 'returnKey', user: User) {
    const index = db.bookings.findIndex((b) => b.id === id)
    if (index === -1) throw new BookingError(404, 'Booking not found')
    const updated = changeBooking(db.bookings[index], action, user, Date.now())
    db.bookings[index] = updated
    return delay(updated)
  },
}
