export type Tone = 'blue' | 'green' | 'purple'
export type BookingStatus = 'CONFIRMED' | 'KEY_ISSUED' | 'COMPLETED' | 'CANCELLED'

export interface Room {
  id: string
  name: string
  capacity: number
  floor: string
  amenities: string[]
}

export interface Booking {
  id: string
  roomId: string
  title: string
  date: string // YYYY-MM-DD
  start: string // HH:mm
  end: string // HH:mm
  endDate?: string // YYYY-MM-DD when supplied by the API
  startTime?: string // Original API timestamp
  endTime?: string
  organizerId: string
  organizerName: string
  status: BookingStatus
  keyIssuedAt?: string
  returnedAt?: string
  tone: Tone
}

export interface User {
  id: string
  name: string
  role: 'USER' | 'ADMIN'
}

export interface SearchCriteria {
  date: string
  start: string
  durationMin: number
  capacity: number
}

export type BookingInput = Pick<Booking, 'roomId' | 'title' | 'date' | 'start' | 'end'>
