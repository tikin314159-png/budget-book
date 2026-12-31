import { toDateKey, type DateKey } from '../../lib/date'
import type { KpiPeriod } from './kpi/kpi'

/** 朝10時までは前日の続きとして扱う。日・週・月の切り替わりはすべてこれに従う */
export const DAY_START_HOUR = 10

export const dayOf = (date: Date): DateKey => toDateKey(date, DAY_START_HOUR)

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('ja-JP', { weekday: 'short' })

/** 例：12月30日（水） */
export function formatDay(date: DateKey): string {
  const [, month, day] = date.split('-').map(Number)
  return `${month}月${day}日（${WEEKDAY_FORMAT.format(new Date(`${date}T00:00:00`))}）`
}

/** その日を含む期間の初日。週は月曜、月は1日から始まる */
export function periodStartOf(period: KpiPeriod, day: DateKey): DateKey {
  if (period === 'month') return `${day.slice(0, 7)}-01`
  const monday = new Date(`${day}T00:00:00Z`)
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  return monday.toISOString().slice(0, 10)
}

/** その日を含む月の末日 */
export function monthEndOf(day: DateKey): DateKey {
  const [year, month] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
}
