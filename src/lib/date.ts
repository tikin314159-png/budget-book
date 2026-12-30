import { useEffect, useState } from 'react'

/** 'YYYY-MM-DD' 形式の日付（端末のローカル日付） */
export type DateKey = string

const DAY_MS = 24 * 60 * 60 * 1000
const CHECK_MS = 30 * 1000

/** dayStartHour を渡すと、その時刻より前は「前日」として扱う */
export function toDateKey(date: Date, dayStartHour = 0): DateKey {
  const shifted = new Date(date)
  shifted.setHours(shifted.getHours() - dayStartHour)
  const month = String(shifted.getMonth() + 1).padStart(2, '0')
  const day = String(shifted.getDate()).padStart(2, '0')
  return `${shifted.getFullYear()}-${month}-${day}`
}

export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  // 2月30日のような存在しない日付を除く
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

/** from から to までの日数。to が過去なら負の数 */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

/** 今日の日付。日付が変わったときだけ再描画する */
export function useToday(dayStartHour = 0): DateKey {
  const [today, setToday] = useState(() => toDateKey(new Date(), dayStartHour))

  useEffect(() => {
    const check = () => setToday(toDateKey(new Date(), dayStartHour))
    const timer = window.setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [dayStartHour])

  return today
}
