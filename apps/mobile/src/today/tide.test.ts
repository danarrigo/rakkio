/// <reference types="node" />

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { computeTide } from './tide.ts'

const day = new Date(2026, 10, 28)
const at = (hour: number, minute = 0) => new Date(2026, 10, 28, hour, minute)
const book = (from: Date, to: Date, title = 'x') => ({ start: from, end: to, title })
const hm = (date: Date | undefined) =>
  date ? `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}` : null

test('overlapping bookings rise above the bank and count once as booked time', () => {
  const tide = computeTide(day, [book(at(10), at(11)), book(at(10, 30), at(11, 30))], at(7))
  assert.deepEqual(
    tide.overlaps.map((span) => [hm(span.start), hm(span.end)]),
    [['10:30', '11:00']],
  )
  assert.equal(tide.bookedMinutes, 90)
  assert.equal(Math.max(...tide.levels), 2)
})

test('next free starts now when the current moment is free', () => {
  const tide = computeTide(day, [book(at(16, 30), at(18))], at(19, 1))
  assert.equal(hm(tide.nextFree?.start), '19:01')
  assert.equal(tide.nextFree?.end.getTime(), new Date(2026, 10, 29).getTime())
})

test('next free skips gaps shorter than thirty minutes', () => {
  const tide = computeTide(day, [book(at(9), at(10)), book(at(10, 20), at(12))], at(9, 30))
  assert.equal(hm(tide.nextFree?.start), '12:00')
})

test('a free stretch already under way must still last thirty minutes from now', () => {
  const tide = computeTide(day, [book(at(10), at(11))], at(9, 40))
  assert.equal(hm(tide.nextFree?.start), '11:00')
})

test('early bookings widen the window and overnight bookings are clipped to the day', () => {
  const tide = computeTide(
    day,
    [book(at(5), at(6)), book(at(23), new Date(2026, 10, 29, 2))],
    at(4),
  )
  assert.equal(hm(tide.windowStart), '5:00')
  assert.equal(tide.bookedMinutes, 120)
})

test('a day that is over has no next free time', () => {
  const tide = computeTide(day, [], new Date(2026, 10, 29, 9))
  assert.equal(tide.nextFree, null)
})
