import type { DateKey } from '../../../lib/date'

/** 'YYYY-MM' 形式の年月 */
export type Month = string

export const monthOf = (date: DateKey): Month => date.slice(0, 7)

function shiftMonth(month: Month, offset: number): Month {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7)
}

export const previousMonth = (month: Month) => shiftMonth(month, -1)
export const nextMonth = (month: Month) => shiftMonth(month, 1)

export function lastDayOf(month: Month): number {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number, 0)).getUTCDate()
}

export const formatMonth = (month: Month) => `${month.slice(0, 4)}年${Number(month.slice(5))}月`

/** 例：12/24 */
export const formatShort = (date: DateKey) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`

/** 例：1月10日（日） */
export function formatWithWeekday(date: DateKey): string {
  const weekday = '日月火水木金土'[new Date(`${date}T00:00:00Z`).getUTCDay()]
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日（${weekday}）`
}
