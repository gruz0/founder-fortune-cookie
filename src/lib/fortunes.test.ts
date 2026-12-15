import { describe, expect, it } from 'vitest'
import {
  ADVICE,
  dailyNumber,
  EPOCH,
  FORTUNES,
  fortuneForDate,
  hashString,
  isRareNumber,
  localDateStr,
  METRICS,
  nextStreak,
  pickIndex,
  prevDateStr,
} from './fortunes'

// The product is "everyone on earth gets the same fortune today". That holds only
// while selection is a pure function of the date. Appending to a bank is safe;
// reordering or removing an entry shifts every positional index and rewrites
// everyone's past and future fortunes.

function utcDateStr(ms: number) {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

describe('pickIndex', () => {
  it('is stable and in range for the same date and channel', () => {
    const date = '2026-09-14'
    const a = pickIndex(date, 'fortune', FORTUNES.length)
    expect(pickIndex(date, 'fortune', FORTUNES.length)).toBe(a)
    expect(a).toBeGreaterThanOrEqual(0)
    expect(a).toBeLessThan(FORTUNES.length)
  })

  it('keeps the three channels independent', () => {
    const date = '2026-09-14'
    const picks = [pickIndex(date, 'fortune', 100), pickIndex(date, 'metric', 100), pickIndex(date, 'advice', 100)]
    expect(new Set(picks).size).toBeGreaterThan(1)
  })
})

describe('fortuneForDate', () => {
  it('returns the same fortune when replayed', () => {
    const first = fortuneForDate('2026-12-25')
    expect(fortuneForDate('2026-12-25')).toEqual(first)
    expect(first.fortune.length).toBeGreaterThan(0)
    expect(first.lucky.length).toBeGreaterThan(0)
    expect(first.unlucky.length).toBeGreaterThan(0)
  })

  it('gives a new fortune on most consecutive days', () => {
    let differing = 0
    let previous: string | null = null
    for (let i = 0; i < 30; i += 1) {
      const fortune = fortuneForDate(utcDateStr(Date.parse('2026-07-01') + i * 86_400_000)).fortune
      if (previous !== null && fortune !== previous) differing += 1
      previous = fortune
    }
    expect(differing).toBeGreaterThanOrEqual(20)
  })
})

describe('daily number', () => {
  it('starts at 1 on the epoch and increments daily', () => {
    expect(dailyNumber(EPOCH)).toBe(1)
    expect(dailyNumber(utcDateStr(Date.parse(EPOCH) + 86_400_000))).toBe(2)
  })

  it('marks every 13th fortune as rare', () => {
    expect(isRareNumber(13)).toBe(true)
    expect(isRareNumber(26)).toBe(true)
    expect(isRareNumber(12)).toBe(false)
    expect(isRareNumber(14)).toBe(false)
  })
})

describe('known-date lock', () => {
  it('derives the launch-day indices from the raw hash', () => {
    const date = '2026-06-23'
    expect(pickIndex(date, 'fortune', FORTUNES.length)).toBe(hashString(`${date}:fortune`) % FORTUNES.length)
    expect(pickIndex(date, 'metric', METRICS.length)).toBe(hashString(`${date}:metric`) % METRICS.length)
    expect(pickIndex(date, 'advice', ADVICE.length)).toBe(hashString(`${date}:advice`) % ADVICE.length)
  })
})

describe('localDateStr', () => {
  it('zero-pads the local date', () => {
    expect(localDateStr(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('streaks', () => {
  it('steps back one day across month, year and leap boundaries', () => {
    expect(prevDateStr('2026-06-23')).toBe('2026-06-22')
    expect(prevDateStr('2026-07-01')).toBe('2026-06-30')
    expect(prevDateStr('2026-01-01')).toBe('2025-12-31')
    expect(prevDateStr('2024-03-01')).toBe('2024-02-29')
  })

  it('starts, continues, stays idempotent within a day and resets after a gap', () => {
    expect(nextStreak(0, null, '2026-06-23')).toBe(1)
    expect(nextStreak(6, '2026-06-22', '2026-06-23')).toBe(7)
    expect(nextStreak(7, '2026-06-23', '2026-06-23')).toBe(7)
    expect(nextStreak(7, '2026-06-20', '2026-06-23')).toBe(1)
  })
})
