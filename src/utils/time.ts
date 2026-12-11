export const DAY_START = 8 * 60 // 08:00
export const DAY_END = 18 * 60 // 18:00

export const toMinutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export const toHHmm = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export const addMinutes = (t: string, min: number): string => toHHmm(toMinutes(t) + min)

export const toISODate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const todayISO = (): string => toISODate(new Date())

export const shiftDate = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export const formatDate = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })

export const nowMinutes = (): number => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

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
