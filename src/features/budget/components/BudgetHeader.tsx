import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { isGasConfigured, useGasSettings } from '../../../lib/gas/gasSettings'
import { hasPending } from '../data/finance'
import { useFinance } from '../data/financeRepository'
import { syncFinance, useSyncStatus } from '../data/financeSync'
import { formatMonth, nextMonth, previousMonth, type Month } from '../data/month'

export const BUDGET_TABS = ['残高・記帳', 'カード・決済', 'PlateMark経費', '固定費', '分析・設定'] as const
export type BudgetTab = (typeof BUDGET_TABS)[number]

const ARROW_CLASS = 'double-frame flex size-10 shrink-0 items-center justify-center'

interface Props {
  month: Month
  onMonthChange: (month: Month) => void
  tab: BudgetTab
  onTabChange: (tab: BudgetTab) => void
}

export function BudgetHeader({ month, onMonthChange, tab, onTabChange }: Props) {
  const finance = useFinance()
  const configured = isGasConfigured(useGasSettings())
  const { syncing, error, notice } = useSyncStatus()
  const [guideShown, setGuideShown] = useState(false)

  const pending = hasPending(finance)
  const badge = syncing
    ? 'シート同期中'
    : pending
      ? 'シート未送信の変更あり'
      : !configured
        ? '端末内に保存'
        : finance.syncedAt === null
          ? 'シート未同期'
          : 'シート同期済'
  const guide = guideShown && !configured ? 'シートと同期するには、ホームの歯車設定からGAS URLを設定してください。' : null
  const problem = configured ? error : null

  const handleSync = () => {
    if (configured) void syncFinance(true)
    else setGuideShown(true)
  }

  return (
    <header className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="前の月"
            onClick={() => onMonthChange(previousMonth(month))}
            className={ARROW_CLASS}
          >
            <ChevronLeft size={16} aria-hidden />
          </button>
          <h2 className="font-serif text-[17px] whitespace-nowrap">{formatMonth(month)}</h2>
          <button type="button" aria-label="次の月" onClick={() => onMonthChange(nextMonth(month))} className={ARROW_CLASS}>
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
        <button
          type="button"
          disabled={syncing}
          title="シートと同期する"
          onClick={handleSync}
          className={`flex min-h-9 items-center gap-1 rounded-md border px-2 text-[11px] whitespace-nowrap ${
            pending && !syncing ? 'border-gold/60 bg-gold/10 text-gold' : 'border-mint/50 bg-mint/10 text-mint'
          }`}
        >
          {syncing && <LoaderCircle size={13} aria-hidden className="animate-spin" />}
          {badge}
        </button>
      </div>

      {problem && (
        <p role="alert" className="text-xs text-[#e59a95]">
          {problem}
        </p>
      )}
      {(guide ?? notice) && (
        <p role="status" className="text-xs text-gold">
          {guide ?? notice}
        </p>
      )}

      <nav aria-label="家計簿の表示" className="grid grid-cols-3 gap-1.5">
        {BUDGET_TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={name === tab ? 'page' : undefined}
            onClick={() => onTabChange(name)}
            className={`min-h-10 rounded-md border text-xs font-medium ${
              name === tab ? 'border-sakura bg-sakura text-plum' : 'border-brass bg-panel text-muted'
            }`}
          >
            {name}
          </button>
        ))}
      </nav>
    </header>
  )
}
