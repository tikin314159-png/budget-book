import { History } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { DeleteConfirm } from '../../../components/form'
import { KpiLogModal } from '../kpi/KpiLogModal'
import { deleteKpi, resumeMediumGoal, useKpiLogs } from '../kpi/kpiRepository'
import { EndedGoalSummary } from './EndedGoalSummary'
import type { EndedGoal } from './mediumGoalRules'

interface Props {
  goals: readonly EndedGoal[]
  /** 内容を引き継いで、新しい目標を作る */
  onSucceed: (goal: EndedGoal) => void
  onSaved: (saved: boolean) => void
}

export function MediumGoalArchive({ goals, onSucceed, onSaved }: Props) {
  const hasOldLogs = useKpiLogs().some((log) => log.period === 'month')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [logOpen, setLogOpen] = useState(false)

  return (
    <>
      {goals.length > 0 ? (
        <ul data-testid="medium-archive" className="flex flex-col gap-2">
          {goals.map((goal) => (
            <li key={goal.id} className="rounded-md border border-brass/70 bg-panel px-3 py-2.5">
              <EndedGoalSummary goal={goal} />
              <div className="mt-2">
                {deletingId === goal.id ? (
                  <DeleteConfirm onCancel={() => setDeletingId(null)} onDelete={() => onSaved(deleteKpi(goal.id))} />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {goal.status === 'stopped' && (
                      <Button size="sm" onClick={() => onSucceed(goal)}>
                        引き継いで新しく作る
                      </Button>
                    )}
                    <Button size="sm" onClick={() => onSaved(resumeMediumGoal(goal.id))}>
                      進行中に戻す
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeletingId(goal.id)}>
                      削除
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center text-[13px] text-muted">終了したミディアムゴールはまだありません。</p>
      )}
      {hasOldLogs && (
        <Button size="sm" onClick={() => setLogOpen(true)}>
          <History size={14} strokeWidth={1.75} aria-hidden />
          以前の月間KPIの履歴
        </Button>
      )}
      {logOpen && <KpiLogModal period="month" onClose={() => setLogOpen(false)} />}
    </>
  )
}
