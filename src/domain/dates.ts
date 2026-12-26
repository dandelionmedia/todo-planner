import type { DateString } from './types.ts'

const pad = (value: number, length: number) => String(value).padStart(length, '0')

// 날짜 계산은 UTC로 해서 서머타임의 영향을 받지 않게 한다.
function toUtc(date: DateString): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function fromUtc(date: Date): DateString {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`
}

export function addDays(date: DateString, days: number): DateString {
  const result = toUtc(date)
  result.setUTCDate(result.getUTCDate() + days)
  return fromUtc(result)
}

/** 2026-02-30처럼 실제로 없는 날짜도 거부한다. */
export function isDateString(value: unknown): value is DateString {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    fromUtc(toUtc(value)) === value
  )
}

/** 사용자의 현지 날짜. toISOString()은 UTC 날짜라서 쓰지 않는다. */
export function today(now: Date = new Date()): DateString {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`
}

/** 날짜가 속한 주의 월요일과 일요일 */
export function weekOf(date: DateString): { start_date: DateString; end_date: DateString } {
  const daysFromMonday = (toUtc(date).getUTCDay() + 6) % 7
  const start_date = addDays(date, -daysFromMonday)
  return { start_date, end_date: addDays(start_date, 6) }
}

export interface Period {
  start_date: DateString
  end_date: DateString
}

export function isInPeriod(date: DateString, period: Period): boolean {
  return period.start_date <= date && date <= period.end_date
}

/** 기간 중 하루라도 해당 연도에 속하는지 */
export function overlapsYear(period: Period, year: number): boolean {
  return Number(period.start_date.slice(0, 4)) <= year && year <= Number(period.end_date.slice(0, 4))
}

/** 화면 표시용. 예: 12월 27일 일요일 */
export function formatDate(date: DateString): string {
  return toUtc(date).toLocaleDateString('ko-KR', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
}

/** 화면 표시용. 예: 2026년 12월 21일~12월 27일. 해가 바뀌면 뒤쪽에도 연도를 붙인다. */
export function formatPeriod({ start_date, end_date }: Period): string {
  const format = (date: DateString, withYear: boolean) =>
    toUtc(date).toLocaleDateString('ko-KR', {
      timeZone: 'UTC',
      year: withYear ? 'numeric' : undefined,
      month: 'long',
      day: 'numeric',
    })
  const crossesYear = start_date.slice(0, 4) !== end_date.slice(0, 4)
  return `${format(start_date, true)}~${format(end_date, crossesYear)}`
}
