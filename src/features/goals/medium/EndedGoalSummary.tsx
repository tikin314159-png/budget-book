import { formatProgress } from '../progress/progress'
import { useMediumGoals } from '../kpi/kpiRepository'
import { endedGoals, formatRange, STATUS_LABELS, type EndedGoal } from './mediumGoalRules'

/** 終了したミディアムゴールの、結果・期間・理由 */
export function EndedGoalSummary({ goal }: { goal: EndedGoal }) {
  const color = goal.status === 'achieved' ? 'border-sakura/70 text-sakura' : 'border-brass text-muted'
  return (
    <>
      <p className="flex items-start gap-1.5 text-[13px] leading-5">
        <span className={`mt-0.5 shrink-0 rounded-sm border px-1 text-[10px] leading-4 ${color}`}>
          {STATUS_LABELS[goal.status]}
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{goal.title}</span>
      </p>
      <p className="mt-1 text-[11px] text-muted tabular-nums">
        {formatRange(goal.startDate, goal.endDate)}
        {goal.type !== 'check' && `・${formatProgress(goal)}`}
      </p>
      {goal.endReason && (
        <p className="mt-1 text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">{goal.endReason}</p>
      )}
    </>
  )
}

/** 月次総評の参考に、その月に終了したミディアムゴールを並べる。なければ何も表示しない */
export function EndedGoalsOfMonth({ month }: { month: string }) {
  const goals = endedGoals(useMediumGoals(), month)
  if (month === '' || goals.length === 0) return null
  return (
    <details className="rounded-md border border-brass/70 bg-ink px-3">
      <summary className="cursor-pointer py-2.5 text-xs">この月に終了したミディアムゴール（{goals.length}件）</summary>
      <ul className="flex max-h-[25dvh] flex-col gap-3 overflow-y-auto pb-3">
        {goals.map((goal) => (
          <li key={goal.id}>
            <EndedGoalSummary goal={goal} />
          </li>
        ))}
      </ul>
    </details>
  )
}
