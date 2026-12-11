import assert from 'node:assert/strict'
import test from 'node:test'
import { bookingTime, canIssueKey, changeBooking, isOverdue, validateBookingTime, validateNewBooking } from '../src/services/bookingRules.ts'

const date = '2027-01-12'
const at = (time) => bookingTime(date, time)
const user = { id: 'u-alice', name: 'Alice', role: 'USER' }
const admin = { id: 'u-admin', name: 'Admin', role: 'ADMIN' }
const booking = {
  id: 'first', roomId: 'a101', title: 'Planning', date, start: '10:00', end: '12:00',
  organizerId: user.id, organizerName: user.name, status: 'CONFIRMED', tone: 'blue',
}
const next = { ...booking, id: 'next', organizerId: 'u-bob', start: '10:45', end: '11:30' }

test('booking time rejects the SRS invalid ranges and accepts exactly two hours', () => {
  assert.doesNotThrow(() => validateBookingTime(booking, at('09:00')))
  assert.throws(() => validateBookingTime({ ...booking, end: '12:01' }, at('09:00')),
    { statusCode: 400, message: 'Booking cannot be longer than 2 hours', field: 'end' })
  assert.throws(() => validateBookingTime({ ...booking, end: '09:59' }, at('09:00')),
    { statusCode: 400, message: 'End time must be after start time', field: 'end' })
  assert.throws(() => validateBookingTime(booking, at('10:00')),
    { statusCode: 400, message: 'Start time must be in the future', field: 'start' })
})

test('an end time equal to the start time identifies the end field', () => {
  assert.throws(() => validateBookingTime({ ...booking, end: booking.start }, at('09:00')),
    { statusCode: 400, message: 'End time must be after start time', field: 'end' })
})

test('confirmed and issued bookings block overlaps, while adjacent bookings are permitted', () => {
  for (const status of ['CONFIRMED', 'KEY_ISSUED']) {
    assert.throws(() => validateNewBooking(next, [{ ...booking, status }], at('09:00')),
      { statusCode: 409, message: 'Room is already booked for this time' })
  }
  assert.doesNotThrow(() => validateNewBooking({ ...next, start: '12:00', end: '13:00' }, [booking], at('09:00')))
})

test('key handover is admin-only and includes both endpoints of its window', () => {
  assert.equal(canIssueKey(booking, at('09:45') - 1), false)
  assert.equal(canIssueKey(booking, at('09:45')), true)
  assert.equal(canIssueKey(booking, at('12:00')), true)
  assert.equal(canIssueKey(booking, at('12:00') + 1), false)
  assert.throws(() => changeBooking(booking, 'issueKey', user, at('09:45')), { statusCode: 403 })
  assert.throws(() => changeBooking(booking, 'issueKey', admin, at('09:44')), { statusCode: 400 })
  const issued = changeBooking(booking, 'issueKey', admin, at('09:45'))
  assert.equal(issued.status, 'KEY_ISSUED')
  assert.equal(issued.keyIssuedAt, new Date(at('09:45')).toISOString())
  assert.throws(() => changeBooking(issued, 'cancel', admin, at('09:46')), { statusCode: 400 })
})

test('early key return completes the booking and frees the remaining slot', () => {
  const issued = changeBooking(booking, 'issueKey', admin, at('10:00'))
  assert.throws(() => changeBooking(issued, 'returnKey', user, at('10:40')), { statusCode: 403 })
  const completed = changeBooking(issued, 'returnKey', admin, at('10:40'))
  assert.equal(completed.status, 'COMPLETED')
  assert.equal(completed.returnedAt, new Date(at('10:40')).toISOString())
  assert.doesNotThrow(() => validateNewBooking(next, [completed], at('10:40')))
})

test('overdue keys block only the holder and returning the key unblocks them', () => {
  const issued = changeBooking(booking, 'issueKey', admin, at('10:00'))
  const now = at('12:01')
  const newBooking = { ...booking, id: 'new', roomId: 'a102', start: '13:00', end: '14:00' }
  assert.equal(isOverdue(issued, at('12:00')), false)
  assert.equal(isOverdue(issued, now), true)
  assert.throws(() => validateNewBooking(newBooking, [issued], now),
    { statusCode: 409, message: 'Return the key of your previous booking first' })
  assert.doesNotThrow(() => validateNewBooking({ ...newBooking, organizerId: 'u-bob' }, [issued], now))
  const completed = changeBooking(issued, 'returnKey', admin, now)
  assert.equal(isOverdue(completed, now), false)
  assert.doesNotThrow(() => validateNewBooking(newBooking, [completed], now))
})

test('cancellation retains the record, frees the slot, and rejects another user', () => {
  assert.throws(() => changeBooking(booking, 'cancel', { ...user, id: 'u-bob' }, at('09:00')), { statusCode: 404 })
  assert.throws(() => changeBooking(booking, 'cancel', user, at('10:00')), { statusCode: 400 })
  const cancelled = changeBooking(booking, 'cancel', user, at('09:00'))
  assert.equal(cancelled.id, booking.id)
  assert.equal(cancelled.status, 'CANCELLED')
  assert.doesNotThrow(() => validateNewBooking(next, [cancelled], at('09:00')))
})
