import { describe, expect, it } from 'vitest'
import { parseAmount } from '../src/features/budget/components/money'
import { putTransaction, recordDueFixedCosts, removeTransaction } from '../src/features/budget/data/financeRules'
import { FREEE_COLUMNS, toFreeeCsv } from '../src/features/budget/data/freeeCsv'
import { formatWithWeekday } from '../src/features/budget/data/month'
import {
  availableBalance,
  businessItems,
  fixedCostTotals,
  jcbSchedule,
  payPayBilling,
  sharesBy,
} from '../src/features/budget/data/summary'
import { finance, fixedCost, transaction } from './helpers'

const claude = fixedCost({
  id: 'f2',
  name: 'Claude code',
  currency: 'USD',
  usdAmount: 22,
  amountJpy: 0,
  lastRate: 162.57,
  lastRateDate: '2026-12-28',
})

describe('参考画像の数値', () => {
  const costs = [fixedCost(), claude, fixedCost({ id: 'f3', name: 'サブスク', division: '個人', method: 'PayPay', amountJpy: 600 })]
  const items = [
    transaction({ id: 'j1', method: 'JCB', amount: 2900, date: '2026-12-01' }),
    transaction({ id: 'j2', method: 'JCB', amount: 3577, date: '2026-12-01' }),
    transaction({ id: 'j3', method: 'JCB', amount: 540, date: '2026-12-23', division: 'PlateMark経費' }),
    transaction({ id: 'j4', method: 'JCB', amount: 770, date: '2026-12-22', division: 'PlateMark経費' }),
    transaction({ id: 'p1', amount: 1973 }),
  ]

  it('固定費の合計', () => {
    expect(fixedCostTotals(finance({ fixedCosts: costs }))).toEqual({ total: 7077, personal: 600, business: 6477 })
    const off = costs.map((cost) => ({ ...cost, enabled: false }))
    expect(fixedCostTotals(finance({ fixedCosts: off })).total).toBe(0)
  })

  it('実質利用可能見込額', () => {
    const data = finance({ fixedCosts: costs, transactions: items, baseBalance: 100000 })
    expect(availableBalance(data, '2026-12')).toBe(100000 - 7787 - 600)
    expect(availableBalance({ ...data, baseBalance: null }, '2026-12')).toBeNull()
  })

  it('JCBとPayPayの支払い予定', () => {
    const { next, current } = jcbSchedule(items, '2026-12-30')
    expect(next).toEqual({ from: '2026-11-16', to: '2026-12-15', payDate: '2027-01-10', amount: 6477, count: 2, closed: true })
    expect(current).toEqual({ from: '2026-12-16', to: '2027-01-15', payDate: '2027-02-10', amount: 1310, count: 2, closed: false })
    expect(formatWithWeekday(next.payDate)).toBe('1月10日（日）')
    expect(payPayBilling(items, '2026-12', '2026-12-30')).toMatchObject({ to: '2026-12-31', amount: 1973, closed: false })
    expect(payPayBilling(items, '2026-11', '2026-12-30')).toMatchObject({ to: '2026-11-30', amount: 0, closed: true })
  })

  it('割合', () => {
    expect(sharesBy(items, 'method').map(({ name, percent }) => [name, percent])).toEqual([
      ['JCB', 80],
      ['PayPay', 20],
    ])
  })
})

it('JCBの引落は、締め日と引落日の境目で切り替わる', () => {
  const payDates = (today: string) => {
    const { next, current } = jcbSchedule([], today)
    return [next.payDate, current.payDate]
  }
  expect(payDates('2026-12-10')).toEqual(['2026-12-10', '2027-01-10'])
  expect(payDates('2026-12-11')).toEqual(['2027-01-10', '2027-01-10'])
  expect(payDates('2026-12-16')).toEqual(['2027-01-10', '2027-02-10'])
})

describe('固定費の自動記帳', () => {
  it('引落日を迎えたら未確認で1回だけ記帳する', () => {
    const data = finance({ fixedCosts: [fixedCost({ billingDay: 15 })] })
    expect(recordDueFixedCosts(data, '2026-12-14', 'x')).toBe(data)
    const recorded = recordDueFixedCosts(data, '2026-12-15', 'x')
    expect(recorded.transactions).toMatchObject([
      { date: '2026-12-15', amount: 2900, merchant: 'Google one', confirmed: false, source: '固定費' },
    ])
    expect(recordDueFixedCosts(recorded, '2026-12-31', 'y')).toBe(recorded)
  })

  it('記帳後に削除・改名しても作り直さない', () => {
    const recorded = recordDueFixedCosts(finance({ fixedCosts: [fixedCost()] }), '2026-12-15', 'x')
    const [item] = recorded.transactions
    const removed = removeTransaction(recorded, item.id, 'y')
    expect(recordDueFixedCosts(removed, '2026-12-16', 'z')).toBe(removed)
    const renamed = putTransaction(recorded, { ...item, merchant: '別名' }, 'y')
    expect(recordDueFixedCosts(renamed, '2026-12-16', 'z')).toBe(renamed)
  })

  it('シートに同じ名前の支出がある月は記帳しない', () => {
    const data = finance({ fixedCosts: [fixedCost()], transactions: [transaction({ merchant: 'Google one', amount: 3000 })] })
    expect(recordDueFixedCosts(data, '2026-12-30', 'x').transactions).toHaveLength(1)
  })

  it('ドル建ては新しいレートで換算し、レートがなければ待つ', () => {
    const data = finance({ fixedCosts: [claude], usdJpy: { rate: 150, date: '2026-12-30' } })
    const recorded = recordDueFixedCosts(data, '2026-12-30', 'x')
    expect(recorded.transactions[0].amount).toBe(3300)
    expect(recorded.fixedCosts[0]).toMatchObject({ amountJpy: 3300, lastRate: 150, lastRateDate: '2026-12-30' })
    const noRate = finance({ fixedCosts: [{ ...claude, lastRate: null, lastRateDate: null }] })
    expect(recordDueFixedCosts(noRate, '2026-12-30', 'x')).toBe(noRate)
  })

  it('開かなかった月はさかのぼり、OFFだった月は記帳しない。31日は月末にそろえる', () => {
    const cost = fixedCost({ billingDay: 31 })
    const data = finance({ fixedCosts: [cost], posted: { f1: '2026-08' } })
    expect(recordDueFixedCosts(data, '2026-11-30', 'x').transactions.map(({ date }) => date)).toEqual([
      '2026-11-30',
      '2026-10-31',
      '2026-09-30',
    ])
    const paused = recordDueFixedCosts({ ...data, fixedCosts: [{ ...cost, enabled: false }] }, '2026-11-30', 'x')
    expect(paused.transactions).toHaveLength(0)
    const resumed = recordDueFixedCosts({ ...paused, fixedCosts: [cost] }, '2026-11-30', 'x')
    expect(resumed.transactions.map(({ date }) => date)).toEqual(['2026-11-30'])
  })
})

describe('freee CSV', () => {
  const items = [
    transaction({ id: 'b', date: '2026-12-23', division: 'PlateMark経費', method: 'JCB', amount: 540, category: '消耗品費', merchant: 'A,"B"', memo: '1行\n2行' }),
    transaction({ id: 's', date: '2026-01-05', type: 'income', division: 'PlateMark売上', amount: 12000, category: '売上高', merchant: '客' }),
    transaction({ id: 'p' }),
    transaction({ id: 'old', date: '2025-12-31', division: 'PlateMark経費' }),
  ]

  it('期間ごとに事業の明細だけを選ぶ', () => {
    const ids = (range: 'month' | 'year' | 'all') => businessItems(items, range, '2026-12', '2026-12-30').map(({ id }) => id)
    expect(ids('month')).toEqual(['b'])
    expect(ids('year')).toEqual(['b', 's'])
    expect(ids('all')).toEqual(['b', 's', 'old'])
  })

  it('BOM付き20列で、税区分と記号の扱いが正しい', () => {
    const csv = toFreeeCsv(items.slice(0, 2))
    expect([...new TextEncoder().encode(csv).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(FREEE_COLUMNS).toHaveLength(20)
    const lines = csv.slice(1).split('\r\n')
    expect(lines[0].split(',')).toEqual([...FREEE_COLUMNS])
    expect(lines[1]).toBe('収入,,2026/01/05,,客,売上高,課税売上 10%,12000,内税,,PayPay,,,,,,,,,')
    expect(lines[1].split(',')).toHaveLength(20)
    expect(lines[2]).toBe('支出,,2026/12/23,,"A,""B""",消耗品費,課税仕入 10%,540,内税,,"JCB / 1行\n2行",,,,,,,,,')
  })
})

it('金額の入力を読み取る', () => {
  expect(parseAmount('１，２３４')).toBe(1234)
  expect(parseAmount('-500')).toBe(-500)
  expect(parseAmount('12a')).toBeNull()
  expect(parseAmount('')).toBeNull()
})
