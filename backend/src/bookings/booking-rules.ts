import type { Booking } from '../generated/prisma/client.js';
import { fieldError } from '../common/errors.js';

const MINUTE = 60_000;
const HANDOVER_WINDOW = 15 * MINUTE;
const MAX_DURATION = 120 * MINUTE;

export function validateTime(start: Date, end: Date, now: Date): void {
  if (!(start > now)) throw fieldError('startTime', 'Start time must be in the future');
  if (!(end > start)) throw fieldError('endTime', 'End time must be after start time');
  if (end.getTime() - start.getTime() > MAX_DURATION) {
    throw fieldError('endTime', 'Booking cannot be longer than 2 hours');
  }
}

export function overlaps(booking: Booking, roomId: string, start: Date, end: Date): boolean {
  return booking.roomId === roomId &&
    (booking.status === 'CONFIRMED' || booking.status === 'KEY_ISSUED') &&
    booking.startTime < end && booking.endTime > start;
}

export function isOverdue(booking: Booking, now: Date): boolean {
  return booking.status === 'KEY_ISSUED' && booking.endTime < now;
}

export function canIssueKey(booking: Booking, now: Date): boolean {
  return booking.status === 'CONFIRMED' && now <= booking.endTime &&
    now.getTime() >= booking.startTime.getTime() - HANDOVER_WINDOW;
}
