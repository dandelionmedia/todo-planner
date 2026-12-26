import { afterEach, expect, test, vi } from 'vitest'
import {
  addDays,
  formatDate,
  formatPeriod,
  isDateString,
  isInPeriod,
  overlapsYear,
  today,
  weekOf,
} from './dates.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

test('일요일을 고르면 그 주의 월요일부터 시작한다', () => {
  expect(weekOf('2026-12-27')).toEqual({ start_date: '2026-12-21', end_date: '2026-12-27' })
})

test('월요일을 고르면 그날부터 시작한다', () => {
  expect(weekOf('2026-12-21')).toEqual({ start_date: '2026-12-21', end_date: '2026-12-27' })
})

test('연말연시에 걸친 주를 계산하고 양쪽 연도와 겹친다고 본다', () => {
  const week = weekOf('2026-12-31')
  expect(week).toEqual({ start_date: '2026-12-28', end_date: '2027-01-03' })
  expect([2025, 2026, 2027, 2028].map((year) => overlapsYear(week, year))).toEqual([
    false,
    true,
    true,
    false,
  ])
})

test('윤년의 2월을 넘어가는 주를 계산한다', () => {
  expect(weekOf('2028-02-29')).toEqual({ start_date: '2028-02-28', end_date: '2028-03-05' })
})

test('한국 시각 오전 0시 30분에도 오늘은 그날 날짜다', () => {
  vi.stubEnv('TZ', 'Asia/Seoul')
  const now = new Date('2026-12-26T15:30:00Z')
  expect(now.getHours()).toBe(0) // 시간대가 실제로 적용됐는지 확인
  expect(today(now)).toBe('2026-12-27')
})

test('기간의 첫날과 마지막 날은 포함하고 바깥 날짜는 제외한다', () => {
  const week = weekOf('2026-12-23')
  expect(
    ['2026-12-20', '2026-12-21', '2026-12-27', '2026-12-28'].map((date) => isInPeriod(date, week)),
  ).toEqual([false, true, true, false])
})

test('형식이 다르거나 실제로 없는 날짜를 거부한다', () => {
  expect(isDateString('2028-02-29')).toBe(true)
  for (const value of ['2026-02-29', '2026-13-01', '2026-1-1', '', null, 20261227]) {
    expect(isDateString(value)).toBe(false)
  }
})

test('화면에 표시할 날짜에 요일을 붙인다', () => {
  expect(formatDate('2026-12-27')).toBe('12월 27일 일요일')
})

test('달과 해를 넘어 날짜를 옮긴다', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
})

test('기간을 표시하고, 해가 바뀔 때만 뒤쪽에도 연도를 붙인다', () => {
  expect(formatPeriod(weekOf('2026-12-27'))).toBe('2026년 12월 21일~12월 27일')
  expect(formatPeriod(weekOf('2026-12-31'))).toBe('2026년 12월 28일~2027년 1월 3일')
})
