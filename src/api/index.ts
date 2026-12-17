import type { Booking, BookingInput, Room, Tone, User } from '@/types'
import { campusInstant, campusSlot, shiftDate } from '@/utils/time'

export type Page<T> = { data: T[]; total: number; page: number; limit: number }
export type ListQuery = Record<string, string>
type FieldError = { field: string; message: string }
type RequestOptions = { method?: string; body?: object; signal?: AbortSignal; anonymous?: boolean }

export class ApiError extends Error {
  constructor(readonly statusCode: number, message: string, readonly fields: FieldError[] = []) {
    super(message)
  }
}

let authorization: { token: string; unauthorized: () => void } | undefined

export function setAuthorization(token?: string, unauthorized?: () => void) {
  authorization = token && unauthorized ? { token, unauthorized } : undefined
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!base) throw new Error('The API address is missing. Set VITE_API_URL in the frontend .env file.')
  const session = options.anonymous ? undefined : authorization
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: options.method,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: 'omit',
      signal: options.signal,
    })
  } catch {
    throw new Error('Could not reach the booking API. Check your connection and try again.')
  }
  if (!response.ok) {
    if (response.status === 401 && session === authorization) session?.unauthorized()
    const error = await response.json().catch(() => ({})) as { message?: string; fieldErrors?: FieldError[] }
    const fields = error.fieldErrors ?? []
    throw new ApiError(response.status, fields[0]?.message ?? error.message ?? 'The booking API could not complete the request.', fields)
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

async function listAll<T>(path: string): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const result = await request<Page<T>>(`${path}?page=${page}&limit=50`)
    rows.push(...result.data)
    if (!result.data.length || rows.length >= result.total) return rows
  }
}

function listPage<T>(path: string, query: ListQuery, signal: AbortSignal) {
  return request<Page<T>>(`${path}?${new URLSearchParams(query)}`, { signal })
}

type ApiRoom = { id: string; name: string; capacity: number; location: string; facilities: string[] }
function toRoom({ location, facilities, ...room }: ApiRoom): Room {
  return { ...room, floor: location, amenities: facilities }
}
type ApiBooking = {
  id: string; roomId: string; title: string; userId: string; organizerName?: string
  startTime: string; endTime: string; status: Booking['status']
  keyIssuedAt: string | null; returnedAt: string | null
}
type ApiBusySlot = Pick<ApiBooking, 'roomId' | 'startTime' | 'endTime'>
export type BusySlot = { roomId: string; start: string; end: string }
export const actions = { cancel: 'cancel', issueKey: 'issue-key', returnKey: 'return-key' } as const
export type BookingAction = keyof typeof actions
export type BookingStats = {
  total: number
  overdue: number
  byStatus: Record<Booking['status'], number>
  byRoom: { id: string; name: string; total: number }[]
}

function toBooking(row: ApiBooking): Booking {
  const start = campusSlot(new Date(row.startTime))
  const end = campusSlot(new Date(row.endTime))
  const tones: Tone[] = ['blue', 'green', 'purple']
  return {
    id: row.id, roomId: row.roomId, title: row.title, organizerId: row.userId,
    organizerName: row.organizerName ?? '', status: row.status, date: start.date,
    start: start.time, end: end.time, endDate: end.date,
    startTime: row.startTime, endTime: row.endTime,
    keyIssuedAt: row.keyIssuedAt ?? undefined, returnedAt: row.returnedAt ?? undefined,
    tone: tones[[...row.title].reduce((sum, character) => sum + character.charCodeAt(0), 0) % tones.length],
  }
}

export const api = {
  authenticate(email: string, password: string, name?: string) {
    return request<{ accessToken: string; expiresIn: number; user: User }>(
      name === undefined ? '/auth/login' : '/auth/register',
      { method: 'POST', anonymous: true, body: { email, password, name } },
    )
  },
  async listRooms(): Promise<Room[]> {
    return (await listAll<ApiRoom>('/rooms')).map(toRoom)
  },
  async roomsPage(query: ListQuery, signal: AbortSignal) {
    const result = await listPage<ApiRoom>('/rooms', query, signal)
    return { ...result, data: result.data.map(toRoom) }
  },
  async bookingsPage(admin: boolean, query: ListQuery, signal: AbortSignal) {
    const result = await listPage<ApiBooking>(admin ? '/admin/bookings' : '/bookings/me', query, signal)
    return { ...result, data: result.data.map(toBooking) }
  },
  roomAvailability(id: string, startTime: string, endTime: string, signal: AbortSignal) {
    const query = new URLSearchParams({ startTime, endTime })
    return request<{ available: boolean }>(`/rooms/${encodeURIComponent(id)}/availability?${query}`, { signal })
  },
  bookingStats() {
    return request<BookingStats>('/admin/stats')
  },
  async listPersonalBookings() {
    return (await listAll<ApiBooking>('/bookings/me')).map(toBooking)
  },
  async schedule(date: string, signal?: AbortSignal): Promise<BusySlot[]> {
    const startTime = campusInstant(date, '00:00').toISOString()
    const endTime = campusInstant(shiftDate(date, 1), '00:00').toISOString()
    const query = new URLSearchParams({ startTime, endTime })
    const slots = await request<ApiBusySlot[]>(`/rooms/schedule?${query}`, { signal })
    return slots.map(slot => ({
      roomId: slot.roomId,
      start: Date.parse(slot.startTime) <= Date.parse(startTime)
        ? '00:00' : campusSlot(new Date(slot.startTime)).time,
      end: Date.parse(slot.endTime) >= Date.parse(endTime)
        ? '24:00' : campusSlot(new Date(slot.endTime)).time,
    }))
  },
  async createBooking(input: BookingInput) {
    const { roomId, title, date, start, end } = input
    return toBooking(await request<ApiBooking>('/bookings', {
      method: 'POST',
      body: { roomId, title, startTime: campusInstant(date, start).toISOString(), endTime: campusInstant(date, end).toISOString() },
    }))
  },
  async updateBooking(id: string, action: BookingAction) {
    return toBooking(await request<ApiBooking>(`/bookings/${encodeURIComponent(id)}/${actions[action]}`, { method: 'PATCH' }))
  },
  async editBooking(id: string, input: { title: string; startTime: string; endTime: string }) {
    return toBooking(await request<ApiBooking>(`/bookings/${encodeURIComponent(id)}`, { method: 'PATCH', body: input }))
  },
}
