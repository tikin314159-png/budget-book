import { useState } from 'react'
import { useToday } from '../../../lib/date'
import { DAY_START_HOUR } from '../calendar'
import { dueText } from '../medium/mediumGoalRules'
import { MediumGoalsModal } from '../medium/MediumGoalsModal'
import { averagePercent, formatProgress, isAchieved } from '../progress/progress'
import { ProgressBar } from '../progress/ProgressBar'
import { isMediumGoal, KPI_PERIOD_LABELS, type KpiPeriod } from './kpi'
import { useKpis } from './kpiRepository'
import { SmallGoalsModal } from './SmallGoalsModal'

/** 目標の層ごとのまとめカード。タップすると一覧を開く。保留・終了したものは数えない */
export function KpiCard({ period }: { period: KpiPeriod }) {
  const today = useToday(DAY_START_HOUR)
  const all = useKpis().filter((kpi) => kpi.period === period)
  const kpis = all.filter((kpi) => !isMediumGoal(kpi) || kpi.status === 'active')
  const heldCount = all.filter((kpi) => isMediumGoal(kpi) && kpi.status === 'onHold').length
  const [open, setOpen] = useState(false)
  const [first] = kpis
  const percent = averagePercent(kpis)
  const GoalsModal = period === 'month' ? MediumGoalsModal : SmallGoalsModal

  let note = heldCount > 0 ? `保留中 ${heldCount}件` : 'タップして追加'
  if (kpis.length === 1) note = `${isMediumGoal(first) ? `${dueText(first, today)}・` : ''}${formatProgress(first)}`
  else if (kpis.length > 1) note = `ほか${kpis.length - 1}件・達成 ${kpis.filter(isAchieved).length} / ${kpis.length}`

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="double-frame flex min-w-0 flex-col px-3.5 py-3 text-left"
      >
        <span className="flex w-full items-center justify-between text-[11px] text-muted">
          {KPI_PERIOD_LABELS[period]}
          <span className="text-sm font-medium text-sakura tabular-nums">{first ? `${percent}%` : '-'}</span>
        </span>
        <span className="mt-1.5 w-full truncate text-sm font-medium">{first?.title ?? '未設定'}</span>
        <ProgressBar percent={percent} className="mt-2.5 h-1.5 w-full" />
        <span className="mt-2 w-full truncate text-[11px] text-muted tabular-nums">{note}</span>
      </button>
      {open && <GoalsModal onClose={() => setOpen(false)} />}
    </>
  )
}
