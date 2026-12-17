import type { Booking, BookingInput, User } from '../types/index'
import { campusInstant } from '../utils/time.ts'

const MINUTE = 60_000

export type BookingTimeField = 'start' | 'end'

export class BookingError extends Error {
  readonly statusCode: number
  readonly field?: BookingTimeField

  constructor(statusCode: number, message: string, field?: BookingTimeField) {
    super(message)
    this.statusCode = statusCode
    this.field = field
  }
}

export function bookingTime(date: string, time: string): number {
  return campusInstant(date, time).getTime()
}

export function blocksRoom(booking: Booking): boolean {
  return booking.status === 'CONFIRMED' || booking.status === 'KEY_ISSUED'
}

export function overlapsBooking(booking: Booking, slot: Pick<BookingInput, 'date' | 'start' | 'end'>): boolean {
  return booking.date === slot.date &&
    bookingTime(booking.date, booking.start) < bookingTime(slot.date, slot.end) &&
    bookingTime(booking.date, booking.end) > bookingTime(slot.date, slot.start)
}

export function isOverdue(booking: Booking, now: number): boolean {
  return booking.status === 'KEY_ISSUED' && bookingTime(booking.endDate ?? booking.date, booking.end) < now
}

export function canIssueKey(booking: Booking, now: number): boolean {
  return booking.status === 'CONFIRMED' &&
    now >= bookingTime(booking.date, booking.start) - 15 * MINUTE &&
    now <= bookingTime(booking.endDate ?? booking.date, booking.end)
}

export function canCancel(booking: Booking, user: User, now: number): boolean {
  return booking.status === 'CONFIRMED' && (user.role === 'ADMIN' ||
    (booking.organizerId === user.id && bookingTime(booking.date, booking.start) > now))
}

export function validateBookingTime(input: Pick<BookingInput, 'date' | 'start' | 'end'> & { endDate?: string }, now: number) {
  const start = bookingTime(input.date, input.start)
  const end = bookingTime(input.endDate ?? input.date, input.end)
  if (!Number.isFinite(start) || start <= now) {
    throw new BookingError(400, 'Start time must be in the future', 'start')
  }
  if (!Number.isFinite(end) || end <= start) {
    throw new BookingError(400, 'End time must be after start time', 'end')
  }
  if (end - start > 120 * MINUTE) {
    throw new BookingError(400, 'Booking cannot be longer than 2 hours', 'end')
  }
}

export function validateNewBooking(input: Booking, bookings: Booking[], now: number) {
  if (bookings.some((b) => b.organizerId === input.organizerId && isOverdue(b, now))) {
    throw new BookingError(409, 'Return the key of your previous booking first')
  }
  validateBookingTime(input, now)
  if (bookings.some((b) => b.roomId === input.roomId && blocksRoom(b) && overlapsBooking(b, input))) {
    throw new BookingError(409, 'Room is already booked for this time')
  }
}

export function changeBooking(booking: Booking, action: 'cancel' | 'issueKey' | 'returnKey', user: User, now: number): Booking {
  if (action === 'cancel') {
    if (user.role !== 'ADMIN' && booking.organizerId !== user.id) throw new BookingError(404, 'Booking not found')
    if (!canCancel(booking, user, now)) throw new BookingError(400, 'This booking cannot be cancelled')
    return { ...booking, status: 'CANCELLED' }
  }
  if (user.role !== 'ADMIN') throw new BookingError(403, 'Administrator access required')
  if (action === 'issueKey') {
    if (!canIssueKey(booking, now)) throw new BookingError(400, 'The key can only be issued within the handover window')
    return { ...booking, status: 'KEY_ISSUED', keyIssuedAt: new Date(now).toISOString() }
  }
  if (booking.status !== 'KEY_ISSUED') throw new BookingError(400, 'The key has not been issued')
  return { ...booking, status: 'COMPLETED', returnedAt: new Date(now).toISOString() }
}

export const bookingLabels: Record<Booking['status'], string> = {
  CONFIRMED: 'Confirmed', KEY_ISSUED: 'Key issued', COMPLETED: 'Completed', CANCELLED: 'Cancelled',
}
