export const DAY_START = 8 * 60 // 08:00
export const DAY_END = 18 * 60 // 18:00

export const toMinutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export const toHHmm = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export const addMinutes = (t: string, min: number): string => toHHmm(toMinutes(t) + min)

const campusDateTime = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function campusSlot(date: Date) {
  const parts = Object.fromEntries(campusDateTime.formatToParts(date).map(({ type, value }) => [type, value]))
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

export const toISODate = (date: Date): string => campusSlot(date).date

export const campusInstant = (date: string, time: string): Date => new Date(`${date}T${time}:00+07:00`)

export const todayISO = (): string => toISODate(new Date())

export const shiftDate = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })

export const nowMinutes = (): number => toMinutes(campusSlot(new Date()).time)

/** 30-minute start options between 08:00 and 17:30 */
export const START_OPTIONS: string[] = Array.from({ length: 20 }, (_, i) => toHHmm(DAY_START + i * 30))
export const DURATION_OPTIONS = [30, 60, 90, 120, 180]
export const END_OPTIONS = [
  ...START_OPTIONS,
  ...Array.from({ length: Math.max(...DURATION_OPTIONS) / 30 }, (_, i) => toHHmm(DAY_END + i * 30)),
]
export const CAPACITY_OPTIONS = [2, 4, 6, 8, 10, 12, 16, 20, 30]

export const durationLabel = (min: number): string =>
  min < 60 ? `${min} min` : min % 60 === 0 ? `${min / 60} hr` : `${Math.floor(min / 60)} hr ${min % 60} min`
