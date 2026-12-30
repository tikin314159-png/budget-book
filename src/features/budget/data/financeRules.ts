import type { DateKey } from '../../../lib/date'
import type { Finance, FixedCost, Pending, Transaction, UsdJpy } from './finance'
import { lastDayOf, monthOf, nextMonth, previousMonth, type Month } from './month'
import type { Snapshot } from './wire'

/** 家計簿データの書き換え規則。画面にも保存にも通信にも依存しない関数だけを置く */
const withStamp = (stamps: Record<string, string>, id: string, stamp: string) => ({ ...stamps, [id]: stamp })

/** 同じ id があれば置き換え、なければ追加する。新しい明細は先頭に入れる */
export function putTransaction(finance: Finance, item: Transaction, stamp: string): Finance {
  const { transactions, pending } = finance
  return {
    ...finance,
    transactions: transactions.some(({ id }) => id === item.id)
      ? transactions.map((current) => (current.id === item.id ? item : current))
      : [item, ...transactions],
    pending: { ...pending, transactions: withStamp(pending.transactions, item.id, stamp) },
  }
}

export function removeTransaction(finance: Finance, id: string, stamp: string): Finance {
  const { transactions, pending } = finance
  return {
    ...finance,
    transactions: transactions.filter((item) => item.id !== id),
    pending: { ...pending, transactions: withStamp(pending.transactions, id, stamp) },
  }
}

export function putFixedCost(finance: Finance, cost: FixedCost, stamp: string): Finance {
  const { fixedCosts, pending } = finance
  return {
    ...finance,
    fixedCosts: fixedCosts.some(({ id }) => id === cost.id)
      ? fixedCosts.map((current) => (current.id === cost.id ? cost : current))
      : [...fixedCosts, cost],
    pending: { ...pending, fixedCosts: withStamp(pending.fixedCosts, cost.id, stamp) },
  }
}

export function removeFixedCost(finance: Finance, id: string, stamp: string): Finance {
  const { fixedCosts, pending } = finance
  return {
    ...finance,
    fixedCosts: fixedCosts.filter((cost) => cost.id !== id),
    pending: { ...pending, fixedCosts: withStamp(pending.fixedCosts, id, stamp) },
  }
}

const withoutSent = (current: Record<string, string>, sent: Record<string, string> = {}) =>
  Object.fromEntries(Object.entries(current).filter(([id, stamp]) => sent[id] !== stamp))

/** 未送信の変更があるものは手元を、それ以外はシートの内容を採用する */
function mergeList<T extends { id: string }>(server: readonly T[], local: readonly T[], pending: Record<string, string>) {
  const isPending = ({ id }: T) => Object.hasOwn(pending, id)
  const localById = new Map(local.map((item) => [item.id, item]))
  const serverIds = new Set(server.map(({ id }) => id))
  return {
    kept: server.flatMap((item) => (isPending(item) ? (localById.get(item.id) ?? []) : item)),
    added: local.filter((item) => isPending(item) && !serverIds.has(item.id)),
  }
}

/** sent は今回送った未送信の印。送信中に再び変更されたものは未送信のまま残る */
export function applySnapshot(finance: Finance, snapshot: Snapshot, sent?: Pending): Finance {
  const pending: Pending = {
    transactions: withoutSent(finance.pending.transactions, sent?.transactions),
    fixedCosts: withoutSent(finance.pending.fixedCosts, sent?.fixedCosts),
    baseBalance: finance.pending.baseBalance === sent?.baseBalance ? null : finance.pending.baseBalance,
  }
  const transactions = mergeList(snapshot.transactions, finance.transactions, pending.transactions)
  const fixedCosts = mergeList(snapshot.fixedCosts, finance.fixedCosts, pending.fixedCosts)
  return {
    ...finance,
    transactions: [...transactions.added, ...transactions.kept],
    fixedCosts: [...fixedCosts.kept, ...fixedCosts.added],
    baseBalance: pending.baseBalance === null ? snapshot.baseBalance : finance.baseBalance,
    usdJpy: snapshot.usdJpy ?? finance.usdJpy,
    pending,
    syncedAt: snapshot.syncedAt,
    vocabulary: snapshot.vocabulary,
  }
}

type RateSource = Pick<FixedCost, 'lastRate' | 'lastRateDate'>

/** シートから届いたレートと、固定費に残っている直近のレートのうち新しい方 */
export function rateFor({ lastRate, lastRateDate }: RateSource, usdJpy: UsdJpy | null): UsdJpy | null {
  const last = lastRate === null ? null : { rate: lastRate, date: lastRateDate }
  if (!usdJpy || !last) return usdJpy ?? last
  return (usdJpy.date ?? '') >= (last.date ?? '') ? usdJpy : last
}

/** 固定費の円での月額。ドル建てで換算の手がかりが何もなければ null */
export function yenOf(cost: FixedCost, usdJpy: UsdJpy | null): number | null {
  if (cost.currency === 'JPY') return cost.amountJpy
  const rate = rateFor(cost, usdJpy)
  if (rate) return Math.round((cost.usdAmount ?? 0) * rate.rate)
  return cost.amountJpy > 0 ? cost.amountJpy : null
}

/** 未処理の月。初めての固定費は今月だけ、以後は開かなかった月の分もさかのぼる */
function unpostedMonths(lastPosted: Month | undefined, current: Month): Month[] {
  if (lastPosted === undefined) return [current]
  const months: Month[] = []
  for (let month = nextMonth(lastPosted); month <= current; month = nextMonth(month)) months.push(month)
  return months
}

function billingDateOf({ billingDay }: FixedCost, month: Month): DateKey {
  return `${month}-${String(Math.min(billingDay, lastDayOf(month))).padStart(2, '0')}`
}

const transactionIdOf = (cost: FixedCost, month: Month) => `fixed-${cost.id}-${month}`

/** 自動記帳した明細のほか、シート側や手入力で同じ名前の支出が入っている月も記帳済みとみなす */
const isRecorded = ({ transactions }: Finance, cost: FixedCost, month: Month) =>
  transactions.some(
    (item) =>
      item.id === transactionIdOf(cost, month) ||
      (item.type === 'expense' && item.merchant === cost.name && monthOf(item.date) === month),
  )

/** 1か月分を記帳する。レートが分からず円に直せなければ null */
function recordFixedCost(finance: Finance, cost: FixedCost, month: Month, stamp: string): Finance | null {
  const amount = yenOf(cost, finance.usdJpy)
  if (amount === null) return null
  const rate = cost.currency === 'USD' ? rateFor(cost, finance.usdJpy) : null
  const conversion = rate ? `$${(cost.usdAmount ?? 0).toFixed(2)} × ${rate.rate}円` : ''
  const recorded = putTransaction(
    finance,
    {
      id: transactionIdOf(cost, month),
      date: billingDateOf(cost, month),
      type: 'expense',
      division: cost.division,
      method: cost.method,
      amount,
      merchant: cost.name,
      category: cost.category,
      source: '固定費',
      confirmed: false,
      memo: [cost.memo, conversion].filter(Boolean).join(' / '),
    },
    stamp,
  )
  if (!rate) return recorded
  return putFixedCost(recorded, { ...cost, amountJpy: amount, lastRate: rate.rate, lastRateDate: rate.date }, stamp)
}

const withPosted = (finance: Finance, cost: FixedCost, month: Month): Finance => ({
  ...finance,
  posted: { ...finance.posted, [cost.id]: month },
})

/**
 * 引落日を迎えた有効な固定費を「未確認」の明細として記帳する。
 * 記帳済みの月を覚えておくため、記帳後に削除・編集した明細が作り直されることはない。
 * することがなければ、渡された finance をそのまま返す。
 */
export function recordDueFixedCosts(finance: Finance, today: DateKey, stamp: string): Finance {
  const current = monthOf(today)
  let next = finance
  for (const cost of finance.fixedCosts) {
    const posted = finance.posted[cost.id]
    if (!cost.enabled) {
      // OFFだった月の分を、ONに戻したあとで記帳しない
      if (posted !== undefined && posted < previousMonth(current)) next = withPosted(next, cost, previousMonth(current))
      continue
    }
    for (const month of unpostedMonths(posted, current)) {
      if (billingDateOf(cost, month) > today) break
      const recorded = isRecorded(next, cost, month) ? next : recordFixedCost(next, cost, month, stamp)
      if (!recorded) break
      next = withPosted(recorded, cost, month)
    }
  }
  return next
}
