// The day's tide: how many booked things (timed events and scheduled tasks)
// cover each moment. Level 1 is fully booked; above 1 is an overlap.

export interface Booking {
  start: Date
  end: Date
  title: string
}

export interface Span {
  start: Date
  end: Date
}

export interface Tide {
  windowStart: Date
  windowEnd: Date
  /** Booked level at each step from windowStart. */
  levels: number[]
  stepMinutes: number
  overlaps: Span[]
  /** Next free stretch of at least `minFreeMinutes`, starting from now or later. */
  nextFree: Span | null
  bookedMinutes: number
}

const STEP = 5
const DEFAULT_START_HOUR = 6
const MIN_FREE_MINUTES = 30

function atHour(day: Date, hour: number) {
  const value = new Date(day)
  value.setHours(hour, 0, 0, 0)
  return value
}

export function computeTide(day: Date, bookings: Booking[], now: Date): Tide {
  const dayStart = atHour(day, 0)
  const dayEnd = atHour(day, 24)
  const clipped = bookings
    .map((b) => ({
      start: new Date(Math.max(b.start.getTime(), dayStart.getTime())),
      end: new Date(Math.min(b.end.getTime(), dayEnd.getTime())),
    }))
    .filter((b) => b.end > b.start)
  const earliest = clipped.reduce((min, b) => Math.min(min, b.start.getHours()), DEFAULT_START_HOUR)
  const windowStart = atHour(day, earliest)
  const windowEnd = dayEnd
  const steps = Math.round((windowEnd.getTime() - windowStart.getTime()) / 60000 / STEP)
  const levels = new Array<number>(steps).fill(0)
  for (const booking of clipped) {
    const from = Math.floor((booking.start.getTime() - windowStart.getTime()) / 60000 / STEP)
    const to = Math.ceil((booking.end.getTime() - windowStart.getTime()) / 60000 / STEP)
    for (let i = Math.max(0, from); i < Math.min(steps, to); i++) levels[i] += 1
  }

  const at = (i: number) => new Date(windowStart.getTime() + i * STEP * 60000)
  const overlaps: Span[] = []
  let bookedSteps = 0
  for (let i = 0; i < steps; i++) {
    if (levels[i] > 0) bookedSteps++
    if (levels[i] < 2) continue
    const last = overlaps.at(-1)
    if (last && last.end.getTime() === at(i).getTime()) last.end = at(i + 1)
    else overlaps.push({ start: at(i), end: at(i + 1) })
  }

  // A free stretch that is already under way starts now, not at the next step.
  let nextFree: Span | null = null
  const nowIndex = Math.max(0, Math.floor((now.getTime() - windowStart.getTime()) / 60000 / STEP))
  let runStart: Date | null = null
  for (let i = nowIndex; i <= steps; i++) {
    const free = i < steps && levels[i] === 0
    if (free && !runStart) runStart = new Date(Math.max(now.getTime(), at(i).getTime()))
    if (!free && runStart) {
      if (at(i).getTime() - runStart.getTime() >= MIN_FREE_MINUTES * 60000) {
        nextFree = { start: runStart, end: at(i) }
        break
      }
      runStart = null
    }
  }

  return {
    windowStart,
    windowEnd,
    levels,
    stepMinutes: STEP,
    overlaps,
    nextFree,
    bookedMinutes: bookedSteps * STEP,
  }
}

/** Gentle moving average so the curve reads as water, not a bar chart. */
export function smooth(levels: number[], radius = 2): number[] {
  return levels.map((_, i) => {
    let sum = 0
    let count = 0
    for (let j = i - radius; j <= i + radius; j++) {
      if (j < 0 || j >= levels.length) continue
      sum += levels[j]
      count++
    }
    return sum / count
  })
}
