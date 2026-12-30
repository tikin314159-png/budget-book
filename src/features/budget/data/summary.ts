import type { DateKey } from '../../../lib/date'
import { BUSINESS, PERSONAL, SALES, type Finance, type Transaction } from './finance'
import { yenOf } from './financeRules'
import { lastDayOf, monthOf, nextMonth, previousMonth, type Month } from './month'

/** 家計簿の集計。画面にも保存にも依存しない関数だけを置く */
export const sumOf = (items: readonly Transaction[]) => items.reduce((sum, { amount }) => sum + amount, 0)

export const inMonth = (items: readonly Transaction[], month: Month) =>
  items.filter(({ date }) => monthOf(date) === month)

export const isExpense = (item: Transaction) => item.type === 'expense'
export const isExpenseBy = (method: string) => (item: Transaction) => isExpense(item) && item.method === method
export const isPersonalExpense = (item: Transaction) => isExpense(item) && item.division === PERSONAL
export const isBusinessExpense = (item: Transaction) => isExpense(item) && item.division === BUSINESS
export const isSales = (item: Transaction) => item.type === 'income' && item.division === SALES

/** 新しい日付が先頭。同じ日の中では元の並びを保つ */
export const newestFirst = (items: readonly Transaction[]) => [...items].sort((a, b) => b.date.localeCompare(a.date))

export function fixedCostTotals({ fixedCosts, usdJpy }: Finance) {
  const enabled = fixedCosts.filter((cost) => cost.enabled)
  const totalOf = (costs: typeof enabled) => costs.reduce((sum, cost) => sum + (yenOf(cost, usdJpy) ?? 0), 0)
  return {
    total: totalOf(enabled),
    personal: totalOf(enabled.filter(({ division }) => division === PERSONAL)),
    business: totalOf(enabled.filter(({ division }) => division === BUSINESS)),
  }
}

/** 基準残高 − 当月JCB利用 − 当月個人固定費。基準残高が未設定なら null */
export function availableBalance(finance: Finance, month: Month): number | null {
  if (finance.baseBalance === null) return null
  const jcb = sumOf(inMonth(finance.transactions, month).filter(isExpenseBy('JCB')))
  return finance.baseBalance - jcb - fixedCostTotals(finance).personal
}

export interface Share {
  name: string
  amount: number
  percent: number
}

/** 金額の大きい順の内訳 */
export function sharesBy(items: readonly Transaction[], key: 'category' | 'method'): Share[] {
  const totals = new Map<string, number>()
  for (const item of items) {
    const name = item[key] || '未設定'
    totals.set(name, (totals.get(name) ?? 0) + item.amount)
  }
  const total = sumOf(items)
  return [...totals]
    .map(([name, amount]) => ({ name, amount, percent: total > 0 ? Math.round((amount / total) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount)
}

export type BusinessRange = 'month' | 'year' | 'all'

export function businessItems(items: readonly Transaction[], range: BusinessRange, month: Month, today: DateKey) {
  return items.filter((item) => {
    if (!isBusinessExpense(item) && !isSales(item)) return false
    if (range === 'month') return monthOf(item.date) === month
    return range === 'all' || item.date.slice(0, 4) === today.slice(0, 4)
  })
}

interface BillingPeriod {
  from: DateKey
  to: DateKey
  payDate: DateKey
}

export interface Billing extends BillingPeriod {
  amount: number
  count: number
  /** 対象期間が終わり、金額が確定しているか */
  closed: boolean
}

function billingOf(items: readonly Transaction[], method: string, period: BillingPeriod, today: DateKey): Billing {
  const used = items.filter((item) => isExpenseBy(method)(item) && item.date >= period.from && item.date <= period.to)
  return { ...period, amount: sumOf(used), count: used.length, closed: today > period.to }
}

/** PayPay：1日〜月末の利用分を、その月末に支払う */
export function payPayBilling(items: readonly Transaction[], month: Month, today: DateKey): Billing {
  const to = `${month}-${lastDayOf(month)}`
  return billingOf(items, 'PayPay', { from: `${month}-01`, to, payDate: to }, today)
}

/** JCB：前月16日〜当月15日の利用分を、翌月10日に支払う */
export function jcbSchedule(items: readonly Transaction[], today: DateKey) {
  const month = monthOf(today)
  const day = Number(today.slice(8))
  const closedIn = (closing: Month) =>
    billingOf(
      items,
      'JCB',
      { from: `${previousMonth(closing)}-16`, to: `${closing}-15`, payDate: `${nextMonth(closing)}-10` },
      today,
    )
  return {
    /** 今日以降で最初に来る10日の引き落とし */
    next: closedIn(day <= 10 ? previousMonth(month) : month),
    current: closedIn(day <= 15 ? month : nextMonth(month)),
  }
}
