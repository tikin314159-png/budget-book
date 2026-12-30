import { useState } from 'react'
import { averagePercent, formatProgress, isAchieved } from '../progress/progress'
import { ProgressBar } from '../progress/ProgressBar'
import { KPI_PERIOD_LABELS, type KpiPeriod } from './kpi'
import { KpiListModal } from './KpiListModal'
import { useKpis } from './kpiRepository'

/** 期間ごとのまとめカード。タップすると一覧を開く */
export function KpiCard({ period }: { period: KpiPeriod }) {
  const kpis = useKpis().filter((kpi) => kpi.period === period)
  const [open, setOpen] = useState(false)
  const [first] = kpis
  const percent = averagePercent(kpis)

  let note = 'タップして追加'
  if (kpis.length === 1) note = formatProgress(first)
  else if (kpis.length > 1) note = `ほか${kpis.length - 1}件・達成 ${kpis.filter(isAchieved).length} / ${kpis.length}`

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="double-frame flex min-w-0 flex-col px-3.5 py-3 text-left"
      >
        <span className="flex w-full items-center justify-between text-[11px] tracking-wider text-muted">
          {KPI_PERIOD_LABELS[period]}
          <span className="text-sm font-medium tracking-normal text-sakura tabular-nums">
            {first ? `${percent}%` : '-'}
          </span>
        </span>
        <span className="mt-1.5 w-full truncate text-sm font-medium">{first?.title ?? '未設定'}</span>
        <ProgressBar percent={percent} className="mt-2.5 h-1.5 w-full" />
        <span className="mt-2 w-full truncate text-[11px] text-muted tabular-nums">{note}</span>
      </button>
      {open && <KpiListModal period={period} onClose={() => setOpen(false)} />}
    </>
  )
}
