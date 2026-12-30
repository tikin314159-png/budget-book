import { useState } from 'react'
import { yen } from '../components/money'
import { TransactionList } from '../components/TransactionList'
import type { Transaction } from '../data/finance'
import { useFinance } from '../data/financeRepository'
import type { Month } from '../data/month'
import { inMonth, isExpense, isPersonalExpense, sharesBy, sumOf } from '../data/summary'

interface ShareCardProps {
  title: string
  items: readonly Transaction[]
  groupBy: 'category' | 'method'
  barClass: string
}

function ShareCard({ title, items, groupBy, barClass }: ShareCardProps) {
  return (
    <section aria-label={title} className="double-frame p-4">
      <h3 className="font-serif text-[15px] tracking-wide">{title}</h3>
      <p className="mt-1 text-[13px] text-muted">
        合計 <span className="font-medium text-parchment tabular-nums">{yen(sumOf(items))}</span>
      </p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {sharesBy(items, groupBy).map(({ name, amount, percent }) => (
          <li key={name}>
            <p className="flex justify-between gap-2 text-[13px]">
              <span className="font-medium">{name}</span>
              <span className="tabular-nums">
                {yen(amount)} <span className="text-[11px] text-muted">{percent}%</span>
              </span>
            </p>
            <div aria-hidden className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink">
              <div className={`h-full rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function AnalysisTab({ month }: { month: Month }) {
  const { transactions } = useFinance()
  const [unconfirmedOnly, setUnconfirmedOnly] = useState(false)
  const items = inMonth(transactions, month)
  const unconfirmed = transactions.filter((item) => !item.confirmed)

  return (
    <>
      <ShareCard
        title="個人支出のカテゴリ別内訳（当月）"
        items={items.filter(isPersonalExpense)}
        groupBy="category"
        barClass="bg-sakura"
      />
      <ShareCard
        title="決済手段別の利用割合（当月・支出）"
        items={items.filter(isExpense)}
        groupBy="method"
        barClass="bg-mint"
      />
      <section aria-label="明細の確認・仕分け" className="double-frame flex flex-col gap-3 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-[15px]">明細の確認・仕分け</h3>
          <button
            type="button"
            aria-pressed={unconfirmedOnly}
            onClick={() => setUnconfirmedOnly(!unconfirmedOnly)}
            className={`min-h-9 rounded-md border px-2.5 text-[11px] font-medium ${
              unconfirmedOnly ? 'border-sakura bg-sakura text-plum' : 'border-brass bg-ink'
            }`}
          >
            未確認のみ表示（全期間 {unconfirmed.length}件）
          </button>
        </div>
        <TransactionList
          key={unconfirmedOnly ? 'unconfirmed' : month}
          items={unconfirmedOnly ? unconfirmed : items}
          emptyText={unconfirmedOnly ? '確認待ちの明細はありません。' : 'この月の明細はまだありません。'}
        />
      </section>
    </>
  )
}
