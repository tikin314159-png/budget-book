import { useState } from 'react'
import { useToday, type DateKey } from '../../../lib/date'
import { downloadFile } from '../../../lib/download'
import { yen } from '../components/money'
import { TransactionList } from '../components/TransactionList'
import type { Transaction } from '../data/finance'
import { useFinance } from '../data/financeRepository'
import { toFreeeCsv } from '../data/freeeCsv'
import { formatShort, formatWithWeekday, type Month } from '../data/month'
import {
  businessItems,
  inMonth,
  isBusinessExpense,
  isExpenseBy,
  isSales,
  jcbSchedule,
  sumOf,
  type BusinessRange,
} from '../data/summary'

const RANGES: readonly { id: BusinessRange; label: string }[] = [
  { id: 'month', label: '表示中の月' },
  { id: 'year', label: '今年' },
  { id: 'all', label: '全期間' },
]

interface SectionProps {
  transactions: readonly Transaction[]
  month: Month
  today: DateKey
}

function BusinessSummary({ transactions, month, today }: SectionProps) {
  const [range, setRange] = useState<BusinessRange>('month')
  const items = businessItems(transactions, range, month, today)
  const sales = sumOf(items.filter(isSales))
  const expenses = sumOf(items.filter(isBusinessExpense))
  const profit = sales - expenses

  const handleDownload = () => {
    const suffix = { month, year: today.slice(0, 4), all: 'all' }[range]
    downloadFile(`platemark-freee-${suffix}.csv`, toFreeeCsv(items), 'text/csv;charset=utf-8')
  }

  return (
    <section aria-label="事業サマリー" className="flex flex-col gap-2.5">
      <h3 className="font-serif text-base tracking-wider">事業サマリー</h3>
      <div className="flex gap-2">
        <select
          aria-label="集計期間"
          value={range}
          onChange={(event) => setRange(event.target.value as BusinessRange)}
          className="h-10 min-w-0 flex-1 rounded-md border border-brass bg-panel px-2 text-xs"
        >
          {RANGES.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={items.length === 0}
          onClick={handleDownload}
          className="h-10 rounded-md bg-mint px-3 text-xs font-medium whitespace-nowrap text-night disabled:opacity-40"
        >
          確定申告・freee用CSV（{items.length}件）
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-muted">
        freee取引インポート形式（20列・UTF-8 BOM付き）で出力します。税区分は経費＝課税仕入10%／売上＝課税売上10%（内税）として出力します。
      </p>
      <dl className="grid grid-cols-3 gap-2">
        {[
          { label: '売上合計', amount: sales },
          { label: '経費合計', amount: expenses },
          { label: '事業利益', amount: profit },
        ].map(({ label, amount }) => (
          <div key={label} className="double-frame min-w-0 p-2.5">
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className={`mt-0.5 text-sm font-medium tabular-nums ${amount < 0 ? 'text-[#e59a95]' : ''}`}>
              {yen(amount)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function JcbCard({ transactions, month, today }: SectionProps) {
  const items = inMonth(transactions, month).filter(isExpenseBy('JCB'))
  const confirmed = items.filter((item) => item.confirmed).length
  const { next, current } = jcbSchedule(transactions, today)

  return (
    <section aria-label="JCBカード" className="double-frame flex flex-col gap-3 p-3.5">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-[15px]">JCBカード（PlateMark専用）</h3>
          <p className="text-lg font-medium tabular-nums">{yen(sumOf(items))}</p>
        </div>
        <p className="mt-0.5 text-[11px] text-muted">
          対象月の利用合計 ・ 未確認 {items.length - confirmed}件 / 確認済 {confirmed}件
        </p>
      </div>

      <div className="rounded-md border border-sakura/30 bg-sakura/8 p-3">
        <h4 className="mb-2 text-[11px] font-medium text-sakura">支払いスケジュール（毎月15日締め ・ 翌月10日払い）</h4>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px]">
            次回の引落 <strong className="font-medium">{formatWithWeekday(next.payDate)}</strong>
          </p>
          <p className="font-medium tabular-nums">{yen(next.amount)}</p>
        </div>
        <p className="text-[11px] text-muted">
          対象期間 {formatShort(next.from)}〜{formatShort(next.to)} の利用分 ・ {next.count}件
          {!next.closed && '（利用途中）'}
        </p>
        <hr className="my-2.5 border-brass/60" />
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px]">
            現在の締め期間{' '}
            <strong className="font-medium">
              {formatShort(current.from)}〜{formatShort(current.to)}
            </strong>
          </p>
          <p className="font-medium tabular-nums">{yen(current.amount)}</p>
        </div>
        <p className="text-[11px] text-muted">
          {formatWithWeekday(current.payDate)} 引落予定 ・ {current.count}件（利用途中）
        </p>
      </div>

      <TransactionList key={month} items={items} withAccountSelect emptyText="この月のJCBの明細はありません。" />
    </section>
  )
}

export function BusinessTab({ month }: { month: Month }) {
  const { transactions } = useFinance()
  const today = useToday()
  return (
    <>
      <BusinessSummary transactions={transactions} month={month} today={today} />
      <JcbCard transactions={transactions} month={month} today={today} />
    </>
  )
}
