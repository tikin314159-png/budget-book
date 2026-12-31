import { useState } from 'react'
import { useToday } from '../../../lib/date'
import { BalanceModal } from '../components/BalanceModal'
import { yen } from '../components/money'
import { TransactionForm } from '../components/TransactionForm'
import { TransactionList } from '../components/TransactionList'
import { categoriesOf, METHODS, PERSONAL, type TransactionInput } from '../data/finance'
import { addTransaction, useFinance } from '../data/financeRepository'
import type { Month } from '../data/month'
import { availableBalance, inMonth, isBusinessExpense, isPersonalExpense, sumOf } from '../data/summary'

const RECENT_COUNT = 10

function BalanceCard({ month }: { month: Month }) {
  const finance = useFinance()
  const [editing, setEditing] = useState(false)
  const items = inMonth(finance.transactions, month)
  const available = availableBalance(finance, month)

  return (
    <section aria-label="残高" className="double-frame flex flex-col gap-3 p-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs text-muted">実質利用可能見込額</h3>
          <p
            data-testid="available-balance"
            className={`mt-1 text-2xl font-semibold tabular-nums ${available !== null && available < 0 ? 'text-[#e59a95]' : ''}`}
          >
            {available === null ? '—' : yen(available)}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted">基準残高 − 当月JCB利用 − 当月個人固定費</p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="shrink-0 text-right">
          <span className="block text-[11px] text-muted">SMTBネット銀行 基準残高</span>
          <span className="mt-1 inline-block border-b-2 border-dotted border-sakura text-base font-medium text-sakura tabular-nums">
            {finance.baseBalance === null ? 'タップして設定' : yen(finance.baseBalance)}
          </span>
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-md bg-sakura/12 p-3">
          <dt className="text-[11px] text-sakura">個人支出（当月）</dt>
          <dd className="mt-0.5 text-lg font-medium tabular-nums">{yen(sumOf(items.filter(isPersonalExpense)))}</dd>
        </div>
        <div className="rounded-md bg-mint/12 p-3">
          <dt className="text-[11px] text-mint">PlateMark経費（当月）</dt>
          <dd className="mt-0.5 text-lg font-medium tabular-nums">{yen(sumOf(items.filter(isBusinessExpense)))}</dd>
        </div>
      </dl>
      {editing && <BalanceModal balance={finance.baseBalance} onClose={() => setEditing(false)} />}
    </section>
  )
}

function RecordCard() {
  const today = useToday()
  const [draft, setDraft] = useState<{ count: number; initial: TransactionInput }>(() => ({
    count: 0,
    initial: {
      date: today,
      type: 'expense',
      division: PERSONAL,
      method: METHODS[0],
      amount: 0,
      merchant: '',
      category: categoriesOf(PERSONAL)[0],
      memo: '',
    },
  }))

  const handleSave = (input: TransactionInput) => {
    if (!addTransaction(input)) return false
    // 続けて入力しやすいよう、日付や決済手段は残して入力欄を作り直す
    setDraft({ count: draft.count + 1, initial: { ...input, amount: 0, merchant: '', memo: '' } })
    return true
  }

  return (
    <section aria-label="記録する" className="double-frame p-4">
      <h3 className="mb-3 font-serif text-base tracking-wider">記録する</h3>
      <TransactionForm key={draft.count} initial={draft.initial} submitLabel="記録を追加する" onSave={handleSave} />
      <p role="status" className="mt-2 text-center text-xs text-sakura empty:hidden">
        {draft.count > 0 && '記録しました。'}
      </p>
    </section>
  )
}

export function BalanceTab({ month }: { month: Month }) {
  const { transactions } = useFinance()
  return (
    <>
      <BalanceCard month={month} />
      <RecordCard />
      <section aria-label="直近の明細">
        <h3 className="mb-2 font-serif text-base tracking-wider">直近の明細</h3>
        <TransactionList
          key={month}
          items={inMonth(transactions, month)}
          pageSize={RECENT_COUNT}
          emptyText="この月の明細はまだありません。"
        />
      </section>
    </>
  )
}
