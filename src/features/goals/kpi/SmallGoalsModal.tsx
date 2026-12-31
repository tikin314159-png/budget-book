import { History, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { SaveError } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { DAY_START_HOUR } from '../calendar'
import { ProgressRow } from '../progress/ProgressRow'
import type { SmallGoal } from './kpi'
import { KpiLogModal } from './KpiLogModal'
import { setKpiCurrent, useSmallGoals } from './kpiRepository'
import { SmallGoalFormModal } from './SmallGoalFormModal'

export function SmallGoalsModal({ onClose }: { onClose: () => void }) {
  const goals = useSmallGoals()
  const [form, setForm] = useState<{ goal?: SmallGoal } | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  return (
    <Modal title="スモールゴール（週間）" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {goals.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {goals.map((goal) => (
              <ProgressRow
                key={goal.id}
                item={goal}
                onEdit={() => setForm({ goal })}
                onChangeCurrent={(current) => setSaveFailed(!setKpiCurrent(goal.id, current))}
              />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-center text-[13px] text-muted">スモールゴールはまだありません。</p>
        )}
        <p className="text-[11px] leading-normal text-muted">
          毎週月曜の朝{DAY_START_HOUR}時に0へ戻り、それまでの結果は履歴に残ります。
        </p>
        {saveFailed && <SaveError />}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setLogOpen(true)}>
            <History size={15} strokeWidth={1.75} aria-hidden />
            履歴
          </Button>
          <Button variant="primary" onClick={() => setForm({})}>
            <Plus size={16} aria-hidden />
            追加
          </Button>
        </div>
      </div>
      {form && <SmallGoalFormModal goal={form.goal} onClose={() => setForm(null)} />}
      {logOpen && <KpiLogModal period="week" onClose={() => setLogOpen(false)} />}
    </Modal>
  )
}
