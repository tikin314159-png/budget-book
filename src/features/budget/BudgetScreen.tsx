import { useRef, useState } from 'react'
import { toDateKey } from '../../lib/date'
import { BudgetHeader, type BudgetTab } from './components/BudgetHeader'
import { monthOf } from './data/month'
import { AnalysisTab } from './tabs/AnalysisTab'
import { BalanceTab } from './tabs/BalanceTab'
import { BusinessTab } from './tabs/BusinessTab'
import { CardsTab } from './tabs/CardsTab'
import { FixedCostsTab } from './tabs/FixedCostsTab'

export function BudgetScreen() {
  const [month, setMonth] = useState(() => monthOf(toDateKey(new Date())))
  const [tab, setTab] = useState<BudgetTab>('残高・記帳')
  const scroller = useRef<HTMLDivElement>(null)

  const changeTab = (next: BudgetTab) => {
    setTab(next)
    if (scroller.current) scroller.current.scrollTop = 0
  }

  return (
    <section aria-label="家計簿" className="h-full">
      <h1 className="sr-only">家計簿</h1>
      <div
        ref={scroller}
        data-testid="budget-scroll"
        className="flex h-full flex-col gap-4 overflow-y-auto px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-5 *:shrink-0"
      >
        <BudgetHeader month={month} onMonthChange={setMonth} tab={tab} onTabChange={changeTab} />
        {tab === '残高・記帳' && <BalanceTab month={month} />}
        {tab === 'カード・決済' && <CardsTab month={month} />}
        {tab === 'PlateMark経費' && <BusinessTab month={month} />}
        {tab === '固定費' && <FixedCostsTab />}
        {tab === '分析・設定' && <AnalysisTab month={month} />}
      </div>
    </section>
  )
}
