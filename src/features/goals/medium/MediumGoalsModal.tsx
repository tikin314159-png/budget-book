import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { SaveError } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { useToday } from '../../../lib/date'
import { DAY_START_HOUR } from '../calendar'
import { isEnded, type MediumGoal, type MediumGoalInput } from '../kpi/kpi'
import { holdMediumGoal, resumeMediumGoal, setKpiCurrent, useMediumGoals } from '../kpi/kpiRepository'
import { ProgressRow } from '../progress/ProgressRow'
import { EndGoalModal } from './EndGoalModal'
import { MediumGoalArchive } from './MediumGoalArchive'
import { MediumGoalFormModal } from './MediumGoalFormModal'
import { dueText, endedGoals, formatRange, STATUS_LABELS, successorOf } from './mediumGoalRules'

type OpenModal = { name: 'form'; goal?: MediumGoal; draft?: MediumGoalInput } | { name: 'end'; goal: MediumGoal }

interface DetailsProps {
  goal: MediumGoal
  today: string
  onSaved: (saved: boolean) => void
  onEnd: () => void
}

/** 進捗の行の下に添える、状態・期間・メモと操作 */
function GoalDetails({ goal, today, onSaved, onEnd }: DetailsProps) {
  const due = dueText(goal, today)
  const held = goal.status === 'onHold'
  return (
    <div className="px-3 pb-2.5">
      <p className="text-[11px] text-muted tabular-nums">
        <span className={held ? '' : 'text-sakura'}>{STATUS_LABELS[goal.status]}</span>・
        {formatRange(goal.startDate, goal.dueDate)}
        <span className={due === '期限切れ' ? 'text-[#e59a95]' : ''}>（{due}）</span>
      </p>
      {goal.note && (
        <p className="mt-1 text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-muted">{goal.note}</p>
      )}
      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          aria-label={`${held ? '再開する' : '保留にする'}：${goal.title}`}
          onClick={() => onSaved(held ? resumeMediumGoal(goal.id) : holdMediumGoal(goal.id))}
        >
          {held ? '再開する' : '保留にする'}
        </Button>
        <Button size="sm" aria-label={`終了・仕切り直す：${goal.title}`} onClick={onEnd}>
          終了・仕切り直す
        </Button>
      </div>
    </div>
  )
}

export function MediumGoalsModal({ onClose }: { onClose: () => void }) {
  const goals = useMediumGoals()
  const today = useToday(DAY_START_HOUR)
  const ended = endedGoals(goals)
  // 進行中を先に、保留を後に並べる
  const current = goals
    .filter((goal) => !isEnded(goal))
    .sort((a, b) => Number(a.status === 'onHold') - Number(b.status === 'onHold'))
  const [showArchive, setShowArchive] = useState(false)
  const [modal, setModal] = useState<OpenModal | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const handleSaved = (saved: boolean) => setSaveFailed(!saved)

  const views = [
    { archive: false, label: `進行中・保留（${current.length}）` },
    { archive: true, label: `アーカイブ（${ended.length}）` },
  ]

  return (
    <Modal title="ミディアムゴール" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1.5">
          {views.map(({ archive, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={archive === showArchive}
              onClick={() => setShowArchive(archive)}
              className="h-10 rounded-md border border-brass bg-ink text-xs text-muted aria-pressed:border-sakura aria-pressed:text-sakura"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex max-h-[60dvh] flex-col gap-3 overflow-y-auto">
          {showArchive ? (
            <MediumGoalArchive
              goals={ended}
              onSucceed={(goal) => setModal({ name: 'form', draft: successorOf(goal, today) })}
              onSaved={handleSaved}
            />
          ) : current.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {current.map((goal) => (
                <ProgressRow
                  key={goal.id}
                  item={goal}
                  onEdit={() => setModal({ name: 'form', goal })}
                  onChangeCurrent={(value) => handleSaved(setKpiCurrent(goal.id, value))}
                >
                  <GoalDetails
                    goal={goal}
                    today={today}
                    onSaved={handleSaved}
                    onEnd={() => setModal({ name: 'end', goal })}
                  />
                </ProgressRow>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-[13px] text-muted">進行中のミディアムゴールはありません。</p>
          )}
        </div>

        {saveFailed && <SaveError />}
        {!showArchive && (
          <Button variant="primary" onClick={() => setModal({ name: 'form' })}>
            <Plus size={16} aria-hidden />
            追加
          </Button>
        )}
      </div>
      {modal?.name === 'form' && (
        <MediumGoalFormModal
          goal={modal.goal}
          draft={modal.draft}
          // アーカイブから引き継いで作った目標が、すぐ見えるようにする
          onSaved={() => setShowArchive(false)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.name === 'end' && <EndGoalModal goal={modal.goal} onClose={() => setModal(null)} />}
    </Modal>
  )
}
