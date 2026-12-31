import { useToday } from '../../../lib/date'
import { yen } from '../components/money'
import { TransactionList } from '../components/TransactionList'
import { useFinance } from '../data/financeRepository'
import { formatShort, formatWithWeekday, monthOf, previousMonth, type Month } from '../data/month'
import { inMonth, isExpenseBy, payPayBilling, sumOf, type Billing } from '../data/summary'

function BillingBox({ label, billing }: { label: string; billing: Billing }) {
  return (
    <div className="rounded-md bg-ink p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-[13px] font-medium">
          {label}（{Number(billing.from.slice(5, 7))}月）
        </h4>
        <p className="text-lg font-medium tabular-nums">{yen(billing.amount)}</p>
      </div>
      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
        支払日は月末 {formatWithWeekday(billing.payDate)} ・ 対象期間 {formatShort(billing.from)}〜
        {formatShort(billing.to)}（{billing.closed ? '確定' : '利用途中'}） ・ {billing.count}件
      </p>
    </div>
  )
}

export function CardsTab({ month }: { month: Month }) {
  const { transactions } = useFinance()
  const today = useToday()
  const thisMonth = monthOf(today)
  const items = inMonth(transactions, month).filter(isExpenseBy('PayPay'))

  return (
    <>
      <section aria-label="PayPayの支払い予定" className="double-frame flex flex-col gap-2.5 p-4">
        <div>
          <h3 className="font-serif text-base tracking-wider">PayPayの支払い予定</h3>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            毎月1日〜月末最終日までの利用分を、月末（最終日）に支払い。今月分と先月分の金額・件数を表示します。
          </p>
        </div>
        <BillingBox label="今月分" billing={payPayBilling(transactions, thisMonth, today)} />
        <BillingBox label="先月分" billing={payPayBilling(transactions, previousMonth(thisMonth), today)} />
        <p className="text-[11px] leading-relaxed text-muted">
          JCBカードの支払い予定（15日締め・翌月10日払い）は「PlateMark経費」タブのJCB欄に表示しています。
        </p>
      </section>

      <section aria-label="PayPay 合計" className="double-frame p-4">
        <h3 className="text-xs text-muted">PayPay 合計（当月）</h3>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums">{yen(sumOf(items))}</p>
        <p className="mt-0.5 text-xs text-muted">{items.length}件</p>
      </section>

      <section aria-label="PayPayの明細">
        <h3 className="mb-2 font-serif text-base tracking-wider">PayPayの明細（当月）</h3>
        <TransactionList key={month} items={items} emptyText="この月のPayPayの明細はありません。" />
      </section>
    </>
  )
}
